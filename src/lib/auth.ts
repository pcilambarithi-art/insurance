import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { query } from "./db";

export const SESSION_COOKIE_NAME = "galaxy_session";

export interface SessionPayload {
  userId: number;
  email: string;
  role: "customer" | "admin";
  fullName: string;
}

declare global {
  var __galaxyFallbackJwtSecret: string | undefined;
}

function getJwtSecret(): Uint8Array {
  if (process.env.JWT_SECRET) {
    return new TextEncoder().encode(process.env.JWT_SECRET);
  }
  if (!globalThis.__galaxyFallbackJwtSecret) {
    console.warn(
      "[galaxy-auth] JWT_SECRET not set in environment; generating ephemeral per-process key."
    );
    globalThis.__galaxyFallbackJwtSecret =
      globalThis.crypto.randomUUID() + globalThis.crypto.randomUUID();
  }
  return new TextEncoder().encode(globalThis.__galaxyFallbackJwtSecret);
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({
    userId: payload.userId,
    email: payload.email,
    role: payload.role,
    fullName: payload.fullName,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (
      typeof payload.userId !== "number" ||
      typeof payload.email !== "string" ||
      (payload.role !== "customer" && payload.role !== "admin")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
      fullName: typeof payload.fullName === "string" ? payload.fullName : "",
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const decoded = await verifySessionToken(token);
  if (!decoded) return null;

  // Verify user is still active in DB
  try {
    const res = await query<{
      id: number;
      email: string;
      role: "customer" | "admin";
      is_active: boolean;
    }>("SELECT id, email, role, is_active FROM users WHERE id = $1", [
      decoded.userId,
    ]);
    if (res.rows.length === 0 || !res.rows[0].is_active) {
      return null;
    }
    return {
      userId: res.rows[0].id,
      email: res.rows[0].email,
      role: res.rows[0].role,
      fullName: decoded.fullName,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Authentication required", 401);
  }
  return session;
}

export async function requireAdmin(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new AuthError("Authentication required", 401);
  }
  if (session.role !== "admin") {
    throw new AuthError("Administrator access required", 403);
  }
  return session;
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function getCookieOptions(request?: Request) {
  const isHttps = request
    ? request.headers.get("x-forwarded-proto") === "https" ||
      request.url.startsWith("https://")
    : process.env.FORCE_SECURE_COOKIE === "true";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  };
}
