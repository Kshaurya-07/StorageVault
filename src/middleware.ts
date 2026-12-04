import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "vault_session";
const DEV_ONLY_SECRET = "dev-only-insecure-jwt-secret-do-not-deploy";

/**
 * Server-side page auth for the protected (dashboard) routes.
 *
 * Runs in the Edge runtime, so it must NOT import src/lib/auth.ts
 * (Prisma + bcrypt are not Edge-compatible). It only verifies the JWT
 * signature with `jose`; the full DB re-validation (account status,
 * tokenVersion) already happens in getCurrentUser() inside each route
 * handler / page. Any failure closes the door: redirect to /login.
 *
 * API routes are NOT matched here — they keep returning JSON 401s
 * via getCurrentUser() in their own handlers.
 */
function getJwtSecret(): Uint8Array | null {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      // Fail closed: never sign/verify with a known default in production.
      return null;
    }
    // Dev/test only: same dev-only secret as getJwtSecret() in src/lib/auth.ts.
    return new TextEncoder().encode(DEV_ONLY_SECRET);
  }
  if (secret.length < 32) {
    return null;
  }
  return new TextEncoder().encode(secret);
}

export async function middleware(req: NextRequest) {
  const loginUrl = new URL("/login", req.url);

  const token = req.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    return NextResponse.redirect(loginUrl);
  }

  const secret = getJwtSecret();
  if (!secret) {
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, secret);
    if (!payload.userId || typeof payload.userId !== "string") {
      return NextResponse.redirect(loginUrl);
    }
  } catch {
    // Expired, tampered, or otherwise invalid token: fail closed.
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/settings/:path*",
    "/connect-telegram/:path*",
    "/files/:path*",
    "/favorites/:path*",
    "/recent/:path*",
    "/ai-search/:path*",
    "/analytics/:path*",
  ],
};
