import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { getTelegramService } from "@/lib/telegram/telegramService";
import { isTelegramConnected } from "@/lib/telegram/connectionStatus";
import { decryptData } from "@/lib/crypto";
import { detectCategory } from "@/lib/fileCategories";
import { FileCategory } from "@/lib/types";
import {
  parseMultipartUpload,
  cleanupUpload,
  UploadParseError,
  ParsedUpload,
} from "@/lib/streamingUpload";
import { checkRateLimit, rateLimitedResponse } from "@/lib/rateLimit";

// Tag limits: prevent DB-write amplification via unbounded tag lists.
const MAX_TAGS_PER_FILE = 20;
const MAX_TAG_LENGTH = 50;

/** Parse a pagination param defensively: falls back to `def` on garbage input. */
function parseBoundedInt(
  raw: string | null,
  def: number,
  min: number,
  max: number
): number {
  const n = parseInt(raw ?? "", 10);
  if (!Number.isFinite(n)) return def;
  return Math.min(Math.max(n, min), max);
}

export const dynamic = "force-dynamic";

/**
 * GET /api/files
 * Retrieves the current authenticated user's private files.
 * Strictly enforces ownerUserId isolation.
 */
export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limit: 300 list requests/10 min per user. The file list is
    // refetched on navigation and filter changes, so the bucket is
    // generous; it only caps abusive polling.
    const listLimit = await checkRateLimit(
      `files:list:user:${session.userId}`,
      300,
      10 * 60 * 1000
    );
    if (!listLimit.allowed) return rateLimitedResponse(listLimit.retryAfterMs);

    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category")?.toUpperCase() as
      | FileCategory
      | undefined;
    const search = searchParams.get("search")?.trim();
    const tag = searchParams.get("tag")?.trim();
    const isFavorite = searchParams.get("favorite") === "true";
    const sortBy = searchParams.get("sortBy") || "uploadedAt";
    const sortOrder = searchParams.get("sortOrder") === "asc" ? "asc" : "desc";
    const limit = parseBoundedInt(searchParams.get("limit"), 50, 1, 200);
    const offset = parseBoundedInt(searchParams.get("offset"), 0, 0, Number.MAX_SAFE_INTEGER);

    // Build strictly owner-scoped where filter
    const where: any = {
      ownerUserId: session.userId,
    };

    if (category && ["DOCUMENT", "IMAGE", "VIDEO", "AUDIO", "ARCHIVE", "OTHER"].includes(category)) {
      where.category = category;
    }

    if (isFavorite) {
      where.isFavorite = true;
    }

    if (search) {
      where.displayFilename = {
        contains: search,
      };
    }

    if (tag) {
      where.tags = {
        some: {
          tag: tag,
          ownerUserId: session.userId,
        },
      };
    }

    // Determine sort column
    const orderBy: any = {};
    if (sortBy === "filename" || sortBy === "name") {
      orderBy.displayFilename = sortOrder;
    } else if (sortBy === "size") {
      orderBy.fileSizeBytes = sortOrder;
    } else {
      orderBy.uploadedAt = sortOrder;
    }

    const [files, totalCount] = await Promise.all([
      prisma.file.findMany({
        where,
        orderBy,
        skip: offset,
        take: limit,
        include: {
          tags: {
            select: { tag: true },
          },
        },
      }),
      prisma.file.count({ where }),
    ]);

    const formattedFiles = files.map((f) => ({
      id: f.id,
      ownerUserId: f.ownerUserId,
      telegramMessageId: f.telegramMessageId,
      originalFilename: f.originalFilename,
      displayFilename: f.displayFilename,
      mimeType: f.mimeType,
      fileSizeBytes: Number(f.fileSizeBytes),
      category: f.category,
      uploadStatus: f.uploadStatus,
      isFavorite: f.isFavorite,
      isChunked: f.isChunked,
      uploadedAt: f.uploadedAt.toISOString(),
      updatedAt: f.updatedAt.toISOString(),
      tags: f.tags.map((t) => t.tag),
    }));

    return NextResponse.json({
      files: formattedFiles,
      totalCount,
      limit,
      offset,
    });
  } catch (error: any) {
    console.error("List files error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Failed to list files" }, { status: 500 });
  }
}

/**
 * POST /api/files
 * Uploads a file to the authenticated user's personal Telegram Saved Messages.
 */
export async function POST(req: NextRequest) {
  // Route-level timeout: no matter where the upload stalls (parsing, DB,
  // Telegram), the request MUST complete with an error instead of hanging
  // forever. 15 minutes — matching the client's XHR timeout and the
  // Telegram upload's own max bound. A fixed 90s was killing real uploads:
  // a ~18MB file needs browser→server time (user's upload speed) PLUS the
  // server→Telegram leg, which together routinely exceed 90s.
  const ROUTE_TIMEOUT_MS = 15 * 60_000;
  let timeoutTimer: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutTimer = setTimeout(
      () => reject(new Error(`Upload request timed out after ${ROUTE_TIMEOUT_MS / 1000}s`)),
      ROUTE_TIMEOUT_MS
    );
  });

  try {
    const result = await Promise.race([handleUpload(req), timeoutPromise]);
    return result;
  } catch (error: any) {
    console.error("Upload file error:", error instanceof Error ? error.message : "Unknown error");
    const isTimeout = error?.message?.includes("timed out");
    return NextResponse.json(
      {
        error: isTimeout
          ? "Upload timed out — the server took too long. Please try again."
          : "Failed to upload file to Telegram Saved Messages.",
        code: isTimeout ? "UPLOAD_TIMEOUT" : undefined,
      },
      { status: isTimeout ? 504 : 500 }
    );
  } finally {
    if (timeoutTimer) clearTimeout(timeoutTimer);
  }
}

/** The actual upload logic, separated so POST can race it against a timeout. */
async function handleUpload(req: NextRequest) {
  // Fix 9(c): diagnostic stage logging. The stage name is kept in a
  // variable so the catch block can report exactly where the upload
  // failed. Logs carry filename + size only — never session strings,
  // file contents, or other sensitive values.
  let stage = "auth";
  let logPrefix = "[upload]";
  // Log at entry so a stall before auth (or a request that never reaches
  // the handler) is distinguishable from a stall inside a later stage.
  console.log("[upload] request received");
  try {
    const session = await getCurrentUser(req);
    if (!session) {
      // The request body was never read — cancel it so the 401 response
      // is not delayed waiting for an unconsumed upload stream.
      try {
        await req.body?.cancel();
      } catch {
        /* body already closed/disturbed — ignore */
      }
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.log(`[upload] auth ok user=${session.userId}`);

    // Rate limit: 60 uploads/hour per user. Each upload is a full
    // browser→server→Telegram transfer (up to 15 min per request), so
    // 60/hr — one a minute sustained — is far above any real bulk
    // session while still capping upload floods.
    const uploadLimit = await checkRateLimit(
      `files:upload:user:${session.userId}`,
      60,
      60 * 60 * 1000
    );
    if (!uploadLimit.allowed) return rateLimitedResponse(uploadLimit.retryAfterMs);

    // Check user's Telegram connection
    stage = "telegram-connection-check";
    console.log("[upload] stage telegram-connection-check");
    const conn = await prisma.telegramConnection.findUnique({
      where: { userId: session.userId },
    });

    if (!isTelegramConnected(conn)) {
      return NextResponse.json(
        {
          error:
            "Telegram account is not connected. Please connect your personal Telegram account to enable Saved Messages storage.",
          code: "TELEGRAM_NOT_CONNECTED",
        },
        { status: 400 }
      );
    }

    // Decrypt the user's personal Telegram session
    stage = "decrypt-session";
    let sessionString: string;
    try {
      sessionString = decryptData(conn.encryptedSessionReference!);
    } catch {
      return NextResponse.json(
        {
          error: "Failed to decrypt Telegram authorization. Please reconnect your Telegram account.",
        },
        { status: 500 }
      );
    }

    // Parse multipart form data as a STREAM: the file part flows straight to
    // a temp file on disk and is never fully buffered in server memory
    // (prevents OOM on multi-GB uploads). The temp file is always cleaned
    // up in the finally block below.
    stage = "parse-upload";
    console.log("[upload] stage parse-upload starting");
    let parsed: ParsedUpload | null = null;
    try {
      parsed = await parseMultipartUpload(req);
    } catch (err: any) {
      if (err instanceof UploadParseError) {
        // Map codes to fixed client strings; the raw message stays in the
        // server log only (busboy text can include request fragments).
        // Same pattern as chunks/_lib.ts chunkedErrorResponse.
        console.error("[upload] parse error:", err.message);
        const message =
          err.code === "NO_FILE"
            ? "No file provided."
            : err.code === "FILE_TOO_LARGE"
              ? "File size exceeds the maximum allowed size."
              : "Failed to parse upload.";
        return NextResponse.json({ error: message }, { status: 400 });
      }
      throw err;
    }

    const originalFilename = parsed.originalFilename;
    const mimeType = parsed.mimeType;
    const customTags = parsed.tags;
    const category = detectCategory(originalFilename, mimeType);
    logPrefix = `[upload ${originalFilename} (${parsed.fileSize} bytes)]`;
    console.log(`${logPrefix} upload received`);

    try {
      // Upload to the authenticated user's Saved Messages via MTProto.
      // The file streams from the temp file on disk (gramjs reads it in
      // chunks), so server RAM stays flat regardless of file size.
      stage = "telegram-service";
      const telegramService = await getTelegramService();
      console.log(`${logPrefix} Telegram service obtained`);

      stage = "telegram-upload";
      const uploadStarted = Date.now();
      console.log(`${logPrefix} Telegram upload starting`);
      const uploadResult = await telegramService.uploadToSavedMessages({
        sessionString,
        filePath: parsed.filePath,
        fileSizeBytes: parsed.fileSize,
        fileName: originalFilename,
        mimeType,
      });
      console.log(`${logPrefix} Telegram upload done in ${Date.now() - uploadStarted}ms`);

    // Record metadata in database
      stage = "save-metadata";
      const createdFile = await prisma.file.create({
        data: {
          ownerUserId: session.userId,
          telegramMessageId: uploadResult.telegramMessageId,
          telegramFileReference: uploadResult.telegramFileReference || null,
          originalFilename,
          displayFilename: originalFilename,
          mimeType,
          fileSizeBytes: uploadResult.fileSizeBytes as any,
          category,
          uploadStatus: "COMPLETED",
        },
      });

      // Handle initial tags if provided (bounded count + length)
      if (customTags) {
        const tagsList = customTags
          .split(",")
          .map((t) => t.trim().toLowerCase())
          .filter((t) => t.length > 0)
          .map((t) => t.slice(0, MAX_TAG_LENGTH))
          .slice(0, MAX_TAGS_PER_FILE);

        for (const tag of tagsList) {
          await prisma.fileTag.create({
            data: {
              ownerUserId: session.userId,
              fileId: createdFile.id,
              tag,
            },
          }).catch(() => {});
        }
      }

      return NextResponse.json(
        {
          success: true,
          file: {
            id: createdFile.id,
            ownerUserId: createdFile.ownerUserId,
            telegramMessageId: createdFile.telegramMessageId,
            originalFilename: createdFile.originalFilename,
            displayFilename: createdFile.displayFilename,
            mimeType: createdFile.mimeType,
            fileSizeBytes: Number(createdFile.fileSizeBytes),
            category: createdFile.category,
            uploadStatus: createdFile.uploadStatus,
            isFavorite: createdFile.isFavorite,
            uploadedAt: createdFile.uploadedAt.toISOString(),
          },
        },
        { status: 201 }
      );
    } finally {
      // Always remove the temp upload file, success or failure.
      await cleanupUpload(parsed);
    }
  } catch (error: any) {
    // Fix 9(c): log the error message AND the stage that failed, so the
    // next retry's logs show exactly where the upload died.
    console.error(
      `${logPrefix} upload failed at stage "${stage}":`,
      error instanceof Error ? error.message : "Unknown error"
    );
    // Generic message: raw error text can leak Telegram/crypto internals.
    return NextResponse.json(
      { error: "Failed to upload file to Telegram Saved Messages." },
      { status: 500 }
    );
  }
}
