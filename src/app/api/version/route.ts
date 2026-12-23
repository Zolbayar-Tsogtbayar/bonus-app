import { NextResponse } from "next/server";
import { getVersion } from "@/lib/changes";
import { hasValidSession } from "@/lib/session";

/** Polled every few seconds by open screens. Kept cheap: a token check and a one-row read. */
export async function GET() {
  if (!(await hasValidSession())) return NextResponse.json({ error: "Нэвтрээгүй байна" }, { status: 401 });
  return NextResponse.json({ version: await getVersion() }, { headers: { "Cache-Control": "no-store" } });
}
