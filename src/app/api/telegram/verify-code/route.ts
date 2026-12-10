import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { getTelegramService } from "@/lib/telegram/telegramService";
import { encryptData } from "@/lib/crypto";
import { checkRateLimit, rateLimitedResponse } from "@/lib/rateLimit";

/**
 * Maps raw Telegram/MTProto errors to fixed client-facing strings.
 * The raw error is written to the server log in the catch below — it
 * must never reach the client, where codes like PHONE_CODE_INVALID or
 * FLOOD_WAIT_123 would leak Telegram internals.
 */
function toClientErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/PHONE_CODE_INVALID/.test(message)) return "Invalid code";
  if (/PHONE_CODE_EXPIRED/.test(message))
    return "This code has expired. Please request a new one.";
  if (/FLOOD_WAIT/.test(message)) return "Too many attempts — try again later";
  return "Invalid Telegram verification code";
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Brute-force guard: 10 code attempts per 10 minutes per user.
    const attemptLimit = await checkRateLimit(
      `tg:verifycode:user:${session.userId}`,
      10,
      10 * 60 * 1000
    );
    if (!attemptLimit.allowed) return rateLimitedResponse(attemptLimit.retryAfterMs);

    const { phoneCode } = await req.json();
    if (!phoneCode || typeof phoneCode !== "string") {
      return NextResponse.json(
        { error: "Confirmation code is required." },
        { status: 400 }
      );
    }

    const conn = await prisma.telegramConnection.findUnique({
      where: { userId: session.userId },
    });

    if (!conn || !conn.phoneNumber || !conn.phoneCodeHash) {
      return NextResponse.json(
        { error: "No pending verification found. Please request a new code." },
        { status: 400 }
      );
    }

    // Pending codes expire (prevents replay of stale code hashes).
    if (conn.codeExpiresAt && conn.codeExpiresAt.getTime() < Date.now()) {
      await prisma.telegramConnection.update({
        where: { userId: session.userId },
        data: {
          phoneCodeHash: null,
          codeExpiresAt: null,
          connectionStatus: "DISCONNECTED",
        },
      });
      return NextResponse.json(
        { error: "This code has expired. Please request a new one." },
        { status: 400 }
      );
    }

    const telegramService = await getTelegramService();
    const result = await telegramService.signIn({
      phoneNumber: conn.phoneNumber,
      phoneCodeHash: conn.phoneCodeHash,
      phoneCode: phoneCode.trim(),
      userId: session.userId,
    });

    if (result.needs2FA) {
      await prisma.telegramConnection.update({
        where: { userId: session.userId },
        data: {
          connectionStatus: "PENDING_2FA",
        },
      });

      return NextResponse.json({
        success: true,
        needs2FA: true,
        message: "Two-step verification is enabled on this Telegram account. Please enter your cloud password.",
      });
    }

    if (!result.sessionString) {
      return NextResponse.json(
        { error: "Failed to establish Telegram session." },
        { status: 500 }
      );
    }

    // Encrypt the session string with AES-256-GCM before saving to database
    const encryptedSession = encryptData(result.sessionString);

    await prisma.telegramConnection.update({
      where: { userId: session.userId },
      data: {
        encryptedSessionReference: encryptedSession,
        telegramUserId: result.telegramUserId,
        telegramUsername: result.telegramUsername,
        telegramFirstName: result.telegramFirstName,
        connectionStatus: "CONNECTED",
        connectedAt: new Date(),
        phoneCodeHash: null,
        codeExpiresAt: null,
      },
    });

    return NextResponse.json({
      success: true,
      connected: true,
      telegramUsername: result.telegramUsername,
      telegramFirstName: result.telegramFirstName,
      message: "Telegram account connected successfully to your personal Saved Messages!",
    });
  } catch (error: any) {
    console.error("Telegram verify-code error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { error: toClientErrorMessage(error) },
      { status: 400 }
    );
  }
}
