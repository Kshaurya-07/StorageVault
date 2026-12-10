import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { getTelegramService } from "@/lib/telegram/telegramService";
import { isTelegramConnected } from "@/lib/telegram/connectionStatus";
import { decryptData } from "@/lib/crypto";
import { assembleChunkedDownload } from "@/lib/chunkedUpload";
import { checkRateLimit, rateLimitedResponse } from "@/lib/rateLimit";

/**
 * GET /api/files/[id]/download
 * Streams file securely from authenticated user's Telegram Saved Messages.
 * Strict ownership check: Never returns another user's file.
 */
export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getCurrentUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limit: 60 downloads/10 min per user. Each download is a full
    // Telegram fetch, so the bucket is tight enough to cap bandwidth
    // abuse while still allowing rapid re-downloads and previews.
    const dlLimit = await checkRateLimit(
      `files:download:user:${session.userId}`,
      60,
      10 * 60 * 1000
    );
    if (!dlLimit.allowed) return rateLimitedResponse(dlLimit.retryAfterMs);

    // 1. Verify file exists and belongs to this user
    const file = await prisma.file.findFirst({
      where: {
        id: params.id,
        ownerUserId: session.userId,
      },
    });

    if (!file) {
      return NextResponse.json(
        { error: "File not found or access denied." },
        { status: 404 }
      );
    }

    // Chunked files (split because of Telegram's 2GB single-file limit) are
    // reassembled here: every chunk streams from Telegram IN ORDER and the
    // bytes are concatenated into one download. Nothing is buffered — a 50GB
    // file flows through with flat memory.
    if (file.isChunked) {
      return downloadChunkedFile(req, file, session.userId);
    }

    if (!file.telegramMessageId) {
      return NextResponse.json(
        { error: "File not found or access denied." },
        { status: 404 }
      );
    }

    // 2. Resolve user's authorized Telegram connection
    const conn = await prisma.telegramConnection.findUnique({
      where: { userId: session.userId },
    });

    if (!isTelegramConnected(conn)) {
      return NextResponse.json(
        {
          error:
            "Telegram session is not active. Please reconnect your Telegram account.",
        },
        { status: 400 }
      );
    }

    // 3. Decrypt user's personal MTProto session string
    const sessionString = decryptData(conn.encryptedSessionReference!);

    // 4. Download file from user's personal Saved Messages.
    // Stream, don't buffer: downloadStreamFromSavedMessages returns an
    // async iterable of ~1MB Buffer chunks (gramjs iterDownload) and
    // disconnects the MTProto client when the iterator is exhausted or
    // abandoned, so server RAM stays flat no matter how large the file
    // is. Awaiting it here also validates the message exists BEFORE any
    // headers are sent, so a missing message still surfaces as the
    // generic 500 JSON below instead of a truncated download.
    // NOTE: the stream carries no size/mime metadata — Content-Length
    // comes from the File row (fileSizeBytes, non-null BigInt) and the
    // MIME type from the File row, exactly as the chunked path does.
    const telegramService = await getTelegramService();
    const fileStream = await telegramService.downloadStreamFromSavedMessages({
      sessionString,
      messageId: file.telegramMessageId,
    });

    // 5. Stream securely to the user's browser
    // Inline preview is only allowed for safe, directly renderable media types.
    // Everything else (HTML, SVG, scripts, executables, …) is forced to
    // download as an attachment so a malicious upload can never execute
    // in the vault's origin.
    const INLINE_MIME_ALLOWLIST: RegExp[] = [
      /^image\/(png|jpe?g|gif|webp|bmp)$/i,
      /^audio\//i,
      /^video\//i,
    ];
    const servedMime = file.mimeType || "application/octet-stream";
    const requestedInline = req.nextUrl.searchParams.get("inline") === "true";
    const isInline =
      requestedInline && INLINE_MIME_ALLOWLIST.some((re) => re.test(servedMime));
    const dispositionType = isInline ? "inline" : "attachment";
    const safeAscii = file.originalFilename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const encodedFilename = encodeURIComponent(file.originalFilename);

    const headers = new Headers();
    headers.set("Content-Type", servedMime);
    headers.set(
      "Content-Disposition",
      `${dispositionType}; filename="${safeAscii}"; filename*=UTF-8''${encodedFilename}`
    );
    headers.set("Content-Length", Number(file.fileSizeBytes).toString());
    headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
    // Defense-in-depth: never let the browser sniff this response as HTML/JS.
    headers.set("X-Content-Type-Options", "nosniff");

    // Wrap the async iterable in a Web ReadableStream (same enqueue
    // pattern as assembleChunkedDownload below): bytes flow chunk by
    // chunk to the browser. Cancelling the download stops the
    // iteration, which lets the service release its MTProto client
    // (gramjs disconnects in the generator's finally; the mock has
    // nothing to release).
    let cancelled = false;
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        try {
          for await (const chunk of fileStream) {
            if (cancelled) break;
            controller.enqueue(new Uint8Array(chunk));
          }
          if (!cancelled) controller.close();
        } catch (err) {
          controller.error(err);
        }
      },
      cancel() {
        cancelled = true;
      },
    });

    return new NextResponse(stream, {
      status: 200,
      headers,
    });
  } catch (error: any) {
    console.error("File download error:", error instanceof Error ? error.message : "Unknown error");
    // Generic message: raw Telegram/crypto errors can leak internals.
    return NextResponse.json(
      { error: "Failed to download file from Telegram." },
      { status: 500 }
    );
  }
}

/**
 * Streams a chunked file back to the browser as ONE file.
 * Chunks are fetched from the user's Telegram Saved Messages strictly in
 * index order and concatenated on the fly — server RAM stays flat no matter
 * how large the file is. Always served as an attachment: reassembled files
 * can be tens of GB, so inline preview is never attempted.
 */
async function downloadChunkedFile(
  req: NextRequest,
  file: { id: string; originalFilename: string; mimeType: string; fileSizeBytes: bigint },
  userId: string
) {
  try {
    const upload = await prisma.chunkedUpload.findFirst({
      where: { fileId: file.id, ownerUserId: userId },
      include: { chunks: { orderBy: { chunkIndex: "asc" } } },
    });

    if (
      !upload ||
      upload.status !== "COMPLETED" ||
      upload.chunks.length !== upload.totalChunks
    ) {
      return NextResponse.json(
        { error: "File not found or access denied." },
        { status: 404 }
      );
    }
    // Defensive: indexes must be exactly 0..totalChunks-1.
    for (let i = 0; i < upload.chunks.length; i++) {
      if (upload.chunks[i].chunkIndex !== i) {
        return NextResponse.json(
          { error: "File not found or access denied." },
          { status: 404 }
        );
      }
    }

    const conn = await prisma.telegramConnection.findUnique({
      where: { userId },
    });
    if (!isTelegramConnected(conn)) {
      return NextResponse.json(
        {
          error:
            "Telegram session is not active. Please reconnect your Telegram account.",
        },
        { status: 400 }
      );
    }

    let sessionString: string;
    try {
      sessionString = decryptData(conn.encryptedSessionReference!);
    } catch {
      return NextResponse.json(
        { error: "Failed to decrypt Telegram authorization." },
        { status: 500 }
      );
    }

    const telegramService = await getTelegramService();
    const messageIds = upload.chunks.map((c) => c.telegramMessageId);

    const stream = assembleChunkedDownload(
      upload.totalChunks,
      async (chunkIndex: number) =>
        telegramService.downloadStreamFromSavedMessages({
          sessionString,
          messageId: messageIds[chunkIndex],
        })
    );

    const safeAscii = file.originalFilename.replace(/[^a-zA-Z0-9._-]/g, "_");
    const encodedFilename = encodeURIComponent(file.originalFilename);
    const headers = new Headers();
    headers.set("Content-Type", file.mimeType || "application/octet-stream");
    headers.set(
      "Content-Disposition",
      `attachment; filename="${safeAscii}"; filename*=UTF-8''${encodedFilename}`
    );
    headers.set("Content-Length", Number(file.fileSizeBytes).toString());
    headers.set("Cache-Control", "private, no-cache, no-store, must-revalidate");
    headers.set("X-Content-Type-Options", "nosniff");

    return new NextResponse(stream, { status: 200, headers });
  } catch (error: any) {
    console.error("Chunked file download error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { error: "Failed to download file from Telegram." },
      { status: 500 }
    );
  }
}
