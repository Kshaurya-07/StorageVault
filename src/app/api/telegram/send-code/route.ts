import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import prisma from "@/lib/db";
import { getTelegramService } from "@/lib/telegram/telegramService";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rateLimit";

// E.164 international format: + followed by 8-15 digits.
const E164_RE = /^\+[1-9]\d{7,14}$/;
// Verification codes are valid for 15 minutes.
const CODE_TTL_MS = 15 * 60 * 1000;

export async function POST(req: NextRequest) {
  try {
    const session = await getCurrentUser(req);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Rate limits: 5 codes/hour per user; 1 per phone number per 5 minutes.
    // Prevents code-spam harassment of arbitrary numbers and API quota burn.
    const userLimit = await checkRateLimit(
      `tg:sendcode:user:${session.userId}`,
      5,
      60 * 60 * 1000
    );
    if (!userLimit.allowed) return rateLimitedResponse(userLimit.retryAfterMs);

    const { phoneNumber } = await req.json();
    if (!phoneNumber || typeof phoneNumber !== "string") {
      return NextResponse.json(
        { error: "Valid international phone number is required (e.g. +919XXXXXXXXX)." },
        { status: 400 }
      );
    }

    const cleanPhone = phoneNumber.trim();
    if (!E164_RE.test(cleanPhone)) {
      return NextResponse.json(
        { error: "Phone number must be in international format, e.g. +919XXXXXXXXX." },
        { status: 400 }
      );
    }

    const numberLimit = await checkRateLimit(
      `tg:sendcode:number:${cleanPhone}`,
      1,
      5 * 60 * 1000
    );
    if (!numberLimit.allowed) return rateLimitedResponse(numberLimit.retryAfterMs);

    const telegramService = await getTelegramService();

    // Call MTProto sendCode (scoped to this user for pending-client isolation)
    const result = await telegramService.sendCode(cleanPhone, session.userId);

    // Do NOT downgrade a live session: if the user is already connected
    // and only asks for a fresh code (re-link / new number), keep the
    // existing CONNECTED status so the dashboard keeps showing the
    // account as linked and uploads keep working until the new code is
    // verified. The pending code is tracked by phoneCodeHash; the status
    // endpoint reports it via `pendingVerification`.
    const existing = await prisma.telegramConnection.findUnique({
      where: { userId: session.userId },
    });
    const alreadyConnected =
      existing?.connectionStatus === "CONNECTED" &&
      !!existing.encryptedSessionReference;

    // Save phone & phoneCodeHash to user's TelegramConnection
    await prisma.telegramConnection.upsert({
      where: { userId: session.userId },
      create: {
        userId: session.userId,
        phoneNumber: cleanPhone,
        phoneCodeHash: result.phoneCodeHash,
        codeExpiresAt: new Date(Date.now() + CODE_TTL_MS),
        connectionStatus: "PENDING_CODE",
      },
      update: {
        phoneNumber: cleanPhone,
        phoneCodeHash: result.phoneCodeHash,
        codeExpiresAt: new Date(Date.now() + CODE_TTL_MS),
        connectionStatus: alreadyConnected ? "CONNECTED" : "PENDING_CODE",
      },
    });

    // NOTE: phoneCodeHash is stored server-side (TelegramConnection row
    // above) and the client never needs it — verify-code reads it back
    // from the database. It is deliberately NOT returned here.
    return NextResponse.json({
      success: true,
      message: "Confirmation code sent to your Telegram app.",
      isCodeViaApp: result.isCodeViaApp,
      alreadyConnected,
    });
  } catch (error: any) {
    console.error("Telegram send-code error:", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json(
      { error: "Failed to send Telegram confirmation code" },
      { status: 400 }
    );
  }
}
