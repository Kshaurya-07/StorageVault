import { NextResponse } from "next/server";

/**
 * Lightweight liveness probe — no auth required, always 200 when the
 * server is up. Used by WakeUpGate so public visitors never see a 401
 * for /api/auth/me in DevTools just because the page checked whether
 * the server is awake.
 */
export async function GET() {
  return NextResponse.json({ status: "ok" }, { status: 200 });
}
