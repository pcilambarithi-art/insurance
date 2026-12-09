import { NextResponse } from "next/server";
import { query } from "@/lib/db";
import {
  getCookieOptions,
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`login:${ip}`, 25, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait a few minutes and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email or password format" },
        { status: 400 }
      );
    }

    const emailLower = parsed.data.email.toLowerCase();
    const userRes = await query<{
      id: number;
      email: string;
      password_hash: string;
      role: "customer" | "admin";
      is_active: boolean;
      customer_name: string | null;
      admin_name: string | null;
    }>(
      `SELECT u.id, u.email, u.password_hash, u.role, u.is_active,
              cp.full_name AS customer_name,
              au.full_name AS admin_name
       FROM users u
       LEFT JOIN customer_profiles cp ON cp.user_id = u.id
       LEFT JOIN admin_users au ON au.user_id = u.id
       WHERE LOWER(u.email) = $1`,
      [emailLower]
    );

    if (userRes.rows.length === 0) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const user = userRes.rows[0];
    if (!user.is_active) {
      return NextResponse.json(
        { error: "This account is currently disabled. Contact Galaxy Insurance support." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.password_hash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const fullName =
      user.role === "admin"
        ? user.admin_name || "Galaxy Administrator"
        : user.customer_name || user.email.split("@")[0];

    const sessionPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName,
    };

    const token = await signSessionToken(sessionPayload);

    await recordAuditLog({
      actorUserId: user.id,
      actorRole: user.role,
      action: "USER_LOGIN",
      entityType: "users",
      entityId: user.id,
      details: { role: user.role },
      ipAddress: ip,
    });

    const res = NextResponse.json({ user: sessionPayload });
    res.cookies.set(SESSION_COOKIE_NAME, token, getCookieOptions(request));
    return res;
  } catch (err) {
    console.error("[api/auth/login] Error:", err);
    return NextResponse.json(
      { error: "Unable to sign in right now." },
      { status: 500 }
    );
  }
}
