"use server";

import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { createSession, deleteSession } from "@/lib/session";

export type LoginState = { error?: string; username?: string } | undefined;

// Compared against when the username does not exist, so both cases take the same time.
const DUMMY_HASH = "$2b$12$MDnG/wUdU3eR1754.J7OZuHPqA0FQedM6kMoeneEbxMDnQFU3XBZe";

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  if (!username || !password) return { error: "Нэвтрэх нэр, нууц үгээ оруулна уу.", username };

  const user = await db.select().from(schema.staff).where(eq(schema.staff.username, username)).get();
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return { error: "Нэвтрэх нэр эсвэл нууц үг буруу байна.", username };

  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
