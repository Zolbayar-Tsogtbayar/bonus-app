import { NextResponse } from "next/server";
import { jsonError, requireStaff } from "@/lib/api";
import { getMember } from "@/lib/members";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff();
  if (me instanceof NextResponse) return me;

  const id = Number((await params).id);
  if (!Number.isInteger(id)) return jsonError("Буруу дугаар");
  const member = await getMember(id);
  if (!member) return jsonError("Олдсонгүй", 404);
  return NextResponse.json({ member });
}
