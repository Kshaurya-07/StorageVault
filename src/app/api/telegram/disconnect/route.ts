import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { decryptData } from "@/lib/crypto";
import { getTelegramService } from "@/lib/telegram/telegramService";
import { checkRateLimit, rateLimitedResponse } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limit: 10 disconnects/hour per user. Disconnect revokes the
    // MTProto session on Telegram's servers and wipes the local
    // connection — a once-in-a-while action, so 10/hr allows retries
    // while blocking session-churn abuse.
    const discLimit = await checkRateLimit(
      `tg:disconnect:user:${session.userId}`,
      10,
      60 * 60 * 1000
    );
    if (!discLimit.allowed) return rateLimitedResponse(discLimit.retryAfterMs);

    const conn = await prisma.telegramConnection.findUnique({
      where: { userId: session.userId },
    });

    // Best-effort server-side revocation: terminate the MTProto authorization
    // on Telegram's servers so a stolen session string stops working.
    // Failure here must not block the local disconnect.
    if (conn?.encryptedSessionReference) {
      try {
        const sessionString = decryptData(conn.encryptedSessionReference);
        const telegramService = await getTelegramService();
        if (telegramService.revokeSession) {
          await telegramService.revokeSession(sessionString);
        }
      } catch (revokeError) {
        console.warn("Telegram session revocation failed (continuing disconnect):", revokeError instanceof Error ? revokeError.message : "Unknown error");
      }
    }

    if (conn) {
      await prisma.telegramConnection.update({
        where: { userId: session.userId },
        data: {
          encryptedSessionReference: null,
          phoneCodeHash: null,
          codeExpiresAt: null,
          connectionStatus: "DISCONNECTED",
          connectedAt: null,
        },
      });
    }
    // No connection row: nothing to clear — still report success.

    return NextResponse.json({
      success: true,
      message: "Telegram account disconnected successfully.",
    });
  } catch (error: any) {
    console.error("Telegram disconnect error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { error: "Failed to disconnect Telegram account" },
      { status: 500 }
    );
  }
}
