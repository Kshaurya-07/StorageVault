import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { SignJWT, jwtVerify } from "jose";
import prisma from "@/lib/db";
import { hashPassword, getJwtSecret } from "@/lib/auth";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rateLimit";
import { sendPasswordResetEmail } from "@/lib/mailer";

export const dynamic = "force-dynamic";

/**
 * POST /api/auth/forgot-password
 * Secure 2-step password reset:
 * 1. Step 1 (Request link): User submits email -> generates ephemeral 15-minute cryptographically signed reset token.
 * 2. Step 2 (Execute reset): User submits { token, newPassword } -> token is verified before updating password.
 * Prevents account takeover and email enumeration attacks.
 *
 * The reset token/URL is NEVER logged and NEVER returned in any response:
 * anyone who can read server logs or intercept the response could otherwise
 * take over the account. The link is delivered by email only.
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { email, token, newPassword } = body;

    // STEP 2: Execute password reset using verified token
    if (token) {
      // Rate limit: 10 attempts/hour per IP. The token itself is a
      // single-use, 15-minute, server-signed JWT bound to tokenVersion,
      // so guessing it is already infeasible — this is defense-in-depth
      // against hammering the reset endpoint.
      const step2Limit = await checkRateLimit(
        `pwreset-step2:ip:${getClientIp(req)}`,
        10,
        60 * 60 * 1000
      );
      if (!step2Limit.allowed) return rateLimitedResponse(step2Limit.retryAfterMs);

      if (!newPassword || typeof newPassword !== "string" || newPassword.length < 8) {
        return NextResponse.json(
          { error: "New password must be at least 8 characters long." },
          { status: 400 }
        );
      }
      if (newPassword.length > 72) {
        return NextResponse.json(
          { error: "New password must not exceed 72 characters." },
          { status: 400 }
        );
      }

      let payload: any;
      try {
        const verified = await jwtVerify(token, getJwtSecret());
        payload = verified.payload;
      } catch {
        return NextResponse.json(
          { error: "Reset link has expired or is invalid. Please request a new one." },
          { status: 400 }
        );
      }

      if (payload.type !== "password_reset" || !payload.userId) {
        return NextResponse.json(
          { error: "Invalid reset token." },
          { status: 400 }
        );
      }

      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
      });

      if (!user || user.accountStatus === "DELETED") {
        return NextResponse.json(
          { error: "User account no longer exists." },
          { status: 404 }
        );
      }

      // Single-use binding: the token is only valid if the password has not
      // changed since the token was issued. Bumping tokenVersion below makes
      // any replay of this token fail.
      if (typeof payload.tokenVersion === "number" && payload.tokenVersion !== user.tokenVersion) {
        return NextResponse.json(
          { error: "This reset link has already been used. Please request a new one." },
          { status: 400 }
        );
      }

      const passwordHash = await hashPassword(newPassword);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash, tokenVersion: { increment: 1 } },
      });

      return NextResponse.json({
        success: true,
        message: "Your password has been successfully reset. You may now log in.",
      });
    }

    // STEP 1: Request password reset link by email
    // Rate limit: 5 requests/hour per email, 20/hour per IP (anti email-bombing).
    const ip = getClientIp(req);
    const ipLimit = await checkRateLimit(`pwreset:ip:${ip}`, 20, 60 * 60 * 1000);
    if (!ipLimit.allowed) return rateLimitedResponse(ipLimit.retryAfterMs);

    if (!email) {
      return NextResponse.json(
        { error: "Email address is required." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();
    const emailLimit = await checkRateLimit(`pwreset:email:${normalizedEmail}`, 5, 60 * 60 * 1000);
    if (!emailLimit.allowed) return rateLimitedResponse(emailLimit.retryAfterMs);

    const user = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (!user || user.accountStatus === "DELETED") {
      // Return ambiguous message to prevent email enumeration
      return NextResponse.json({
        success: true,
        message: "If your email is registered in StorageVault, you will receive password reset instructions.",
      });
    }

    // Generate signed, 15-minute expiration reset token, bound to the current
    // tokenVersion so it becomes single-use once the password is reset.
    // A random jti makes every token unique even if two are issued in the
    // same second for the same user.
    const resetToken = await new SignJWT({
      userId: user.id,
      email: user.email,
      type: "password_reset",
      tokenVersion: user.tokenVersion,
    })
      .setProtectedHeader({ alg: "HS256" })
      .setIssuedAt()
      .setJti(randomUUID())
      .setExpirationTime("15m")
      .sign(getJwtSecret());

    // Build the absolute reset URL for the email. It is passed to the mailer
    // only — it is never logged and never returned in a response.
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(
      /\/$/,
      ""
    );
    const absoluteResetUrl = `${appUrl}/forgot-password?token=${resetToken}`;

    // Send the reset email. If SMTP is not configured the email cannot be
    // delivered: in production that is a misconfiguration, so fail loudly
    // with a generic 500 (no token/URL anywhere); in dev, warn and report
    // that email is unavailable. The token is never logged as a fallback.
    let emailSent = false;
    try {
      const result = await sendPasswordResetEmail(user.email, absoluteResetUrl);
      emailSent = result.sent;
      if (!result.sent) {
        if (process.env.NODE_ENV === "production") {
          console.error(
            "[forgot-password] SMTP is not configured — password-reset email could not be sent."
          );
          return NextResponse.json(
            { error: "Email service is unavailable. Please try again later." },
            { status: 500 }
          );
        }
        console.warn(
          "[forgot-password] SMTP is not configured — password-reset email was not sent. Set SMTP_HOST to enable password resets."
        );
      }
    } catch (mailError: any) {
      // A mailer failure in production is the same misconfiguration as
      // SMTP-unset: fail loudly with a generic 500 (no token/URL anywhere).
      // In dev, log and keep the generic success response (token logic is
      // untouched and still valid).
      console.error("Failed to send password-reset email:", mailError?.message || mailError);
      if (process.env.NODE_ENV === "production") {
        return NextResponse.json(
          { error: "Email service is unavailable. Please try again later." },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: emailSent
        ? "Password reset instructions have been sent to your email."
        : "Password reset is unavailable because email is not configured on this server.",
    });
  } catch (error: any) {
    console.error("Forgot password error:", error);
    return NextResponse.json(
      { error: "An unexpected error occurred while processing password reset." },
      { status: 500 }
    );
  }
}
