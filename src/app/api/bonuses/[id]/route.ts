import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db, schema } from "@/db";
import { jsonError, requireStaff } from "@/lib/api";
import { bumpVersion } from "@/lib/changes";
import { getMember } from "@/lib/members";

/** Removes a bonus that was given by mistake. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const me = await requireStaff();
  if (me instanceof NextResponse) return me;

  const id = Number((await params).id);
  if (!Number.isInteger(id)) return jsonError("Буруу дугаар");

  const [[row]] = await db.batch([
    db.delete(schema.bonuses).where(eq(schema.bonuses.id, id)).returning({ memberId: schema.bonuses.memberId }),
    bumpVersion(),
  ]);
  if (!row) return jsonError("Олдсонгүй", 404);
  return NextResponse.json({ member: await getMember(row.memberId) });
}
