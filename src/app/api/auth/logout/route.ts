import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentUser, getCookieSettings } from "@/lib/auth";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rateLimit";

/**
 * POST /api/auth/logout
 * Clears the session cookie AND bumps the user's tokenVersion, so the JWT
 * is invalidated server-side immediately — a stolen or copied token cannot
 * be replayed after logout. getCurrentUser() re-validates tokenVersion
 * against the database on every call, so the bump takes effect at once.
 *
 * NOTE: tokenVersion is global per user, so this signs the user out on ALL
 * devices. That is the intended behaviour (same as password change/reset);
 * there is no per-device session to revoke.
 *
 * Rate limit (60/hr per IP) is generous anti-noise, not a security
 * control — logout only clears a cookie, so the cap just stops
 * unauthenticated hammering of an otherwise unguarded endpoint.
 */
export async function POST(req: NextRequest) {
  // Logout only clears a session cookie, so the limit is generous
  // anti-noise (60/hr per IP), not a security control — it just stops
  // unauthenticated hammering of an otherwise unguarded endpoint.
  const rl = await checkRateLimit(
    `auth:logout:ip:${getClientIp(req)}`,
    60,
    60 * 60 * 1000
  );
  if (!rl.allowed) return rateLimitedResponse(rl.retryAfterMs);

  try {
    const session = await getCurrentUser(req);
    if (session) {
      await prisma.user.update({
        where: { id: session.userId },
        data: { tokenVersion: { increment: 1 } },
      });
    }
  } catch (error) {
    // Logout must still clear the cookie even if the DB bump fails
    // (e.g. the user was deleted between validation and update).
    console.error("Logout token invalidation error:", error);
  }

  const response = NextResponse.json({ success: true, message: "Logged out successfully." });
  const cookieSettings = getCookieSettings();
  response.cookies.set(cookieSettings.name, "", {
    ...cookieSettings.options,
    maxAge: 0,
  });
  return response;
}
