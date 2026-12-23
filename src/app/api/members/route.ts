import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import { jsonError, requireStaff } from "@/lib/api";
import { publish } from "@/lib/events";
import { getMember, searchMembers } from "@/lib/members";

export async function GET(request: NextRequest) {
  const me = await requireStaff();
  if (me instanceof NextResponse) return me;
  const q = (request.nextUrl.searchParams.get("q") ?? "").slice(0, 100);
  return NextResponse.json({ members: await searchMembers(q) });
}

const createSchema = z.object({
  name: z.string().trim().min(1, "Нэр оруулна уу").max(100),
});

export async function POST(request: NextRequest) {
  const me = await requireStaff();
  if (me instanceof NextResponse) return me;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Буруу өгөгдөл");

  const { name } = parsed.data;
  const cleanName = name.replace(/\s+/g, " ");
  const [row] = await db
    .insert(schema.members)
    .values({ name: cleanName, nameSearch: cleanName.toLowerCase(), createdBy: me.id })
    .returning({ id: schema.members.id });

  publish({ type: "member:created", memberId: row.id });
  return NextResponse.json({ member: await getMember(row.id) }, { status: 201 });
}
