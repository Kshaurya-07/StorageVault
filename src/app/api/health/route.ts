import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rateLimit";

/**
 * Lightweight liveness probe — no auth required, always 200 when the
 * server is up. Used by WakeUpGate so public visitors never see a 401
 * for /api/auth/me in DevTools just because the page checked whether
 * the server is awake.
 *
 * Rate limit is deliberately very generous (600/hr per IP): the
 * keep-alive cron hits this every 10 minutes (6/hr) and Render may
 * probe it too, so the cap sits ~100x above legitimate traffic and
 * exists only to bound unauthenticated floods.
 */
export async function GET(req: NextRequest) {
  const ip = getClientIp(req);
  const rl = await checkRateLimit(`health:ip:${ip}`, 600, 60 * 60 * 1000);
  if (!rl.allowed) return rateLimitedResponse(rl.retryAfterMs);
  return NextResponse.json({ status: "ok" }, { status: 200 });
}
