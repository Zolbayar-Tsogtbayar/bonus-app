import { eq } from "drizzle-orm";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { cache } from "react";
import { db, schema } from "@/db";

const COOKIE_NAME = "bonus_session";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function secretKey() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET is missing or shorter than 32 characters. Run `npm run setup`.");
  }
  return new TextEncoder().encode(secret);
}

export type CurrentStaff = { id: number; name: string; username: string };

export async function createSession(staffId: number) {
  const token = await new SignJWT({ sid: staffId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(secretKey());

  (await cookies()).set(COOKIE_NAME, token, {
    httpOnly: true,
    // Secure cookies only work over HTTPS; set COOKIE_SECURE=true once you serve the app over HTTPS.
    secure: process.env.COOKIE_SECURE === "true",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function deleteSession() {
  (await cookies()).delete(COOKIE_NAME);
}

async function readStaffId(): Promise<number | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    const id = Number(payload.sid);
    return Number.isInteger(id) ? id : null;
  } catch {
    return null;
  }
}

/** Checks only the signed cookie, without a database lookup. For cheap, read-only endpoints. */
export async function hasValidSession(): Promise<boolean> {
  return (await readStaffId()) !== null;
}

/** The logged-in staff member, or null. Checks the token and that the account still exists. */
export const getCurrentStaff = cache(async (): Promise<CurrentStaff | null> => {
  const id = await readStaffId();
  if (id === null) return null;
  // Database errors are not caught: they should show up in the logs, not look like a logout.
  const row = await db
    .select({ id: schema.staff.id, name: schema.staff.name, username: schema.staff.username })
    .from(schema.staff)
    .where(eq(schema.staff.id, id))
    .get();
  return row ?? null;
});
