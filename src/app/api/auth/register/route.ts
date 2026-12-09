import { NextResponse } from "next/server";
import { withTransaction } from "@/lib/db";
import {
  getCookieOptions,
  hashPassword,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from "@/lib/auth";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { registerSchema } from "@/lib/validation";
import { recordAuditLog } from "@/lib/audit";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  const rl = checkRateLimit(`register:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again shortly." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid registration details" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const emailLower = data.email.toLowerCase();
    const passwordHash = await hashPassword(data.password);

    const createdUser = await withTransaction(async (client) => {
      const existing = await client.query(
        "SELECT id FROM users WHERE LOWER(email) = $1",
        [emailLower]
      );
      if (existing.rows.length > 0) {
        throw new Error("DUPLICATE_EMAIL");
      }

      const userRes = await client.query<{ id: number; email: string; role: "customer" }>(
        `INSERT INTO users (email, password_hash, role, is_active)
         VALUES ($1, $2, 'customer', TRUE)
         RETURNING id, email, role`,
        [emailLower, passwordHash]
      );
      const user = userRes.rows[0];

      await client.query(
        `INSERT INTO customer_profiles (user_id, full_name, phone, city, district, state, pincode)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          user.id,
          data.fullName,
          data.phone,
          data.city,
          data.district,
          data.state,
          data.pincode,
        ]
      );

      return user;
    });

    const sessionPayload = {
      userId: createdUser.id,
      email: createdUser.email,
      role: "customer" as const,
      fullName: data.fullName,
    };

    const token = await signSessionToken(sessionPayload);

    await recordAuditLog({
      actorUserId: createdUser.id,
      actorRole: "customer",
      action: "CUSTOMER_REGISTERED",
      entityType: "users",
      entityId: createdUser.id,
      details: { email: createdUser.email },
      ipAddress: ip,
    });

    const res = NextResponse.json({ user: sessionPayload }, { status: 201 });
    res.cookies.set(SESSION_COOKIE_NAME, token, getCookieOptions(request));
    return res;
  } catch (err) {
    if (err instanceof Error && err.message === "DUPLICATE_EMAIL") {
      return NextResponse.json(
        { error: "An account with this email already exists. Please log in instead." },
        { status: 409 }
      );
    }
    console.error("[api/auth/register] Error:", err);
    return NextResponse.json(
      { error: "Unable to create customer account right now." },
      { status: 500 }
    );
  }
}
