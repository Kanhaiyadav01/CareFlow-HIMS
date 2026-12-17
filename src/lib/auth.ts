import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import { compare } from "bcryptjs";
import { z } from "zod";
import type { Role } from "@prisma/client";
import { db } from "./db";
import { fail } from "./errors";

const name = "careflow";
function key() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("Session key missing");
  return new TextEncoder().encode(secret);
}
const select = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  doctor: { select: { id: true, active: true } },
};
export async function getSession() {
  const token = (await cookies()).get(name)?.value;
  if (!token) return null;
  const verified = await jwtVerify(token, key(), {
    algorithms: ["HS256"],
    issuer: name,
  }).catch(() => null);
  if (!verified?.payload.sub) return null;
  const user = await db.user.findUnique({
    where: { id: verified.payload.sub },
    select,
  });
  if (!user?.active || (user.role === "DOCTOR" && !user.doctor?.active))
    return null;
  return user;
}
export type Actor = NonNullable<Awaited<ReturnType<typeof getSession>>>;
export async function requireAuth() {
  return (await getSession()) ?? fail("Please sign in again", 401);
}
export function requireRole(user: Actor, ...roles: Role[]) {
  if (!roles.includes(user.role)) fail("Access denied", 403);
}
export function checkOrigin(req: Request) {
  const origin = req.headers.get("origin");
  const allowed = [
    process.env.APP_URL,
    process.env.VERCEL_PROJECT_PRODUCTION_URL &&
      "https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_URL && "https://" + process.env.VERCEL_URL,
  ];
  if (
    !origin ||
    !allowed.includes(origin) ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    fail("Invalid request origin or content type", 403);
}
const attempts = new Map<string, { until: number; count: number }>();
export async function login(raw: unknown, req: Request) {
  const { email, password } = z
    .object({
      email: z.string().trim().toLowerCase().email().max(200),
      password: z.string().min(1).max(72),
    })
    .parse(raw);
  const ip = req.headers.get("x-real-ip") || "local";
  const now = Date.now();
  for (const [k, v] of attempts) if (v.until <= now) attempts.delete(k);
  const entry = attempts.get(ip) ?? { count: 0, until: now + 60000 };
  attempts.set(ip, entry);
  if (++entry.count > 20) fail("Too many attempts. Retry in a minute.", 429);
  const user = await db.user.findUnique({
    where: { email },
    select: { ...select, passwordHash: true },
  });
  if (
    !user?.active ||
    !(await compare(password, user.passwordHash)) ||
    (user.role === "DOCTOR" && !user.doctor?.active)
  )
    fail("Incorrect email or password", 401);
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(name)
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(key());
  (await cookies()).set(name, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 28800,
    secure: process.env.NODE_ENV === "production",
  });
  return { name: user.name, role: user.role };
}
export async function logout() {
  (await cookies()).delete(name);
  return { success: true };
}
