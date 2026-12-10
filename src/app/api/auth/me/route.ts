import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { isTelegramConnected } from "@/lib/telegram/connectionStatus";
import { checkRateLimit, rateLimitedResponse } from "@/lib/rateLimit";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentUser(req);
    if (!session) {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    // Rate limit: 300 requests/10 min per user. Hit on every page load
    // and navigation (session check), so the bucket is generous and
    // normal use never trips it. Unauthenticated requests return 401
    // before this check and are not counted.
    const meLimit = await checkRateLimit(
      `auth:me:user:${session.userId}`,
      300,
      10 * 60 * 1000
    );
    if (!meLimit.allowed) return rateLimitedResponse(meLimit.retryAfterMs);

    const user = await prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        email: true,
        name: true,
        accountStatus: true,
        createdAt: true,
        telegramConnection: {
          select: {
            connectionStatus: true,
            encryptedSessionReference: true,
            telegramUserId: true,
            telegramUsername: true,
            telegramFirstName: true,
            connectedAt: true,
          },
        },
      },
    });

    if (!user || user.accountStatus === "DELETED") {
      return NextResponse.json({ authenticated: false }, { status: 401 });
    }

    return NextResponse.json({
      authenticated: true,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
      },
      telegram: {
        // Shared helper — same definition of "connected" as the status
        // endpoint and the upload gate, so the header pill and the
        // dashboard can never disagree with the upload path.
        connected: isTelegramConnected(user.telegramConnection),
        status: user.telegramConnection?.connectionStatus || "DISCONNECTED",
        username: user.telegramConnection?.telegramUsername,
        firstName: user.telegramConnection?.telegramFirstName,
        connectedAt: user.telegramConnection?.connectedAt,
      },
    });
  } catch (error: any) {
    console.error("Auth me error:", error);
    return NextResponse.json({ error: "Failed to verify session" }, { status: 500 });
  }
}
