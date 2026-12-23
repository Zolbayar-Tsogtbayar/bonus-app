import { NextResponse } from "next/server";
import { getCurrentStaff, type CurrentStaff } from "./session";

/** Returns the logged-in staff member, or a 401 response to send back. */
export async function requireStaff(): Promise<CurrentStaff | NextResponse> {
  const me = await getCurrentStaff();
  return me ?? NextResponse.json({ error: "Нэвтрээгүй байна" }, { status: 401 });
}

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
