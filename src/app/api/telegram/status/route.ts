import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { isTelegramConnected, hasPendingVerification } from "@/lib/telegram/connectionStatus";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const session = await getCurrentUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const conn = await prisma.telegramConnection.findUnique({
      where: { userId: session.userId },
    });

    return NextResponse.json({
      // Uses the shared helper: a stored session counts as connected even
      // while a re-link code is pending, so the dashboard and the upload
      // path can never disagree about the account state.
      connected: isTelegramConnected(conn),
      status: conn?.connectionStatus || "DISCONNECTED",
      // True when the user asked for a fresh login code (re-link in
      // progress). The connect page uses this to show the code step even
      // though the previous session is still linked.
      pendingVerification: hasPendingVerification(conn),
      // Field names match /api/auth/me's `telegram` object so all pages
      // can read `.username` consistently (previously `telegramUsername`,
      // which every frontend read as undefined).
      username: conn?.telegramUsername || null,
      userId: conn?.telegramUserId || null,
      firstName: conn?.telegramFirstName || null,
      phoneNumber: conn?.phoneNumber ? conn.phoneNumber.replace(/(\d{3})\d+(\d{4})/, "$1****$2") : null,
      connectedAt: conn?.connectedAt?.toISOString() || null,
    });
  } catch (error: any) {
    console.error("Telegram status error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "Failed to fetch Telegram status" }, { status: 500 });
  }
}
