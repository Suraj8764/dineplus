import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import type { UserRole } from "@/models/User";

const COOKIE_NAME = "veloute_staff_token";

function getAuthSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ?? "veloute-local-dev-session-secret-change-in-prod-2026";
  return new TextEncoder().encode(secret);
}

export interface StaffSession {
  userId: string;
  restaurantId: string;
  restaurantSlug: string;
  role: UserRole;
  name: string;
  title: string;
  email: string;
  avatarUrl: string;
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 10);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function signStaffToken(payload: StaffSession): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(getAuthSecret());
}

export async function verifyStaffToken(token: string): Promise<StaffSession | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.restaurantId !== "string" ||
      typeof payload.role !== "string"
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      restaurantId: payload.restaurantId,
      restaurantSlug: String(payload.restaurantSlug ?? ""),
      role: payload.role as UserRole,
      name: String(payload.name ?? ""),
      title: String(payload.title ?? ""),
      email: String(payload.email ?? ""),
      avatarUrl: String(payload.avatarUrl ?? "/images/stitch/claire-avatar.jpg"),
    };
  } catch {
    return null;
  }
}

export async function setStaffSessionCookie(session: StaffSession): Promise<void> {
  const token = await signStaffToken(session);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export async function clearStaffSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getStaffSession(): Promise<StaffSession | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  return verifyStaffToken(token);
}

export class AuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.status = status;
  }
}

export async function requireStaffSession(
  allowedRoles?: UserRole[]
): Promise<StaffSession> {
  const session = await getStaffSession();
  if (!session) {
    throw new AuthError("Authentication required", 401);
  }
  if (allowedRoles && !allowedRoles.includes(session.role)) {
    throw new AuthError("Insufficient role permissions", 403);
  }
  return session;
}
