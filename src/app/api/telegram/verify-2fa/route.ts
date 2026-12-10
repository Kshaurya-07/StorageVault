import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { getTelegramService } from "@/lib/telegram/telegramService";
import { encryptData } from "@/lib/crypto";
import { checkRateLimit, rateLimitedResponse } from "@/lib/rateLimit";

/**
 * Maps raw Telegram/MTProto errors to fixed client-facing strings.
 * The raw error is written to the server log in the catch below — it
 * must never reach the client, where codes like PASSWORD_HASH_INVALID
 * or FLOOD_WAIT_123 would leak Telegram internals.
 */
function toClientErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : "";
  if (/PASSWORD_HASH_INVALID/.test(message)) return "Invalid 2FA password.";
  if (/FLOOD_WAIT/.test(message)) return "Too many attempts — try again later";
  return "Invalid 2FA password.";
}

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Brute-force guard on the 2FA cloud password: 10 attempts / 10 min.
    const attemptLimit = await checkRateLimit(
      `tg:verify2fa:user:${session.userId}`,
      10,
      10 * 60 * 1000
    );
    if (!attemptLimit.allowed) return rateLimitedResponse(attemptLimit.retryAfterMs);

    const { password } = await req.json();
    if (!password) {
      return NextResponse.json(
        { error: "Two-step verification cloud password is required." },
        { status: 400 }
      );
    }

    const conn = await prisma.telegramConnection.findUnique({
      where: { userId: session.userId },
    });

    if (!conn || conn.connectionStatus !== "PENDING_2FA") {
      return NextResponse.json(
        { error: "No pending 2FA challenge found. Please restart connection." },
        { status: 400 }
      );
    }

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
        { error: "This verification session has expired. Please request a new code." },
        { status: 400 }
      );
    }

    const telegramService = await getTelegramService();
    const result = await telegramService.signIn2FA({
      password,
      phoneNumber: conn.phoneNumber || undefined,
      userId: session.userId,
    });

    if (!result.sessionString) {
      return NextResponse.json(
        { error: "Failed to establish Telegram session via 2FA." },
        { status: 500 }
      );
    }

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
      message: "Telegram 2FA verified. Connected successfully to your personal Saved Messages!",
    });
  } catch (error: any) {
    console.error("Telegram verify-2fa error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { error: toClientErrorMessage(error) },
      { status: 400 }
    );
  }
}
