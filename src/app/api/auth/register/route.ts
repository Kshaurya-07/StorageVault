import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { hashPassword, signSessionToken, getCookieSettings } from "@/lib/auth";
import { checkRateLimit, getClientIp, rateLimitedResponse } from "@/lib/rateLimit";

export async function POST(req: NextRequest) {
  try {
    // Rate limit: 5 registrations per hour per IP (anti-spam / mass-account abuse).
    const rl = await checkRateLimit(`register:ip:${getClientIp(req)}`, 5, 60 * 60 * 1000);
    if (!rl.allowed) return rateLimitedResponse(rl.retryAfterMs);

    const body = await req.json();
    const { email, password, name } = body;

    // Validation
    if (!email || typeof email !== "string" || !email.includes("@")) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    if (!password || typeof password !== "string" || password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    if (password.length > 72) {
      // bcrypt silently truncates beyond 72 bytes; reject to avoid ambiguity.
      return NextResponse.json(
        { error: "Password must not exceed 72 characters." },
        { status: 400 }
      );
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Per-email cap: 3 registrations/hour per email (same pattern as
    // login's per-email throttle). Registration is a once-per-user action,
    // so 3/hr allows a couple of retries while stopping one address from
    // being re-registered in a loop; combined with the per-IP cap — now
    // keyed on the proxy-appended IP, not the spoofable first
    // X-Forwarded-For entry — it closes the rotation bypass.
    const emailLimit = await checkRateLimit(
      `register:email:${normalizedEmail}`,
      3,
      60 * 60 * 1000
    );
    if (!emailLimit.allowed) return rateLimitedResponse(emailLimit.retryAfterMs);

    // Check if user already exists
    const existing = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });

    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    // Hash password and create user in database
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        name: name ? String(name).trim() : null,
        telegramConnection: {
          create: {
            connectionStatus: "DISCONNECTED",
          },
        },
      },
    });

    // Create session token
    const token = await signSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      tokenVersion: user.tokenVersion,
    });

    const response = NextResponse.json(
      {
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
        },
      },
      { status: 201 }
    );

    // Set secure cookie
    const cookieSettings = getCookieSettings();
    response.cookies.set(cookieSettings.name, token, cookieSettings.options);

    return response;
  } catch (error: any) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Internal server error during registration." },
      { status: 500 }
    );
  }
}
