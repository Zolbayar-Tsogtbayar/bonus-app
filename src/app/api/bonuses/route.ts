import { eq } from "drizzle-orm";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { db, schema } from "@/db";
import { jsonError, requireStaff } from "@/lib/api";
import { BONUS_AMOUNTS } from "@/lib/bonus";
import { publish } from "@/lib/events";
import { getMember } from "@/lib/members";

const createSchema = z.object({
  memberId: z.number().int().positive(),
  amount: z.number().refine((n) => (BONUS_AMOUNTS as readonly number[]).includes(n), "Урамшууллын дүнгээс нэгийг сонгоно уу"),
  note: z.string().trim().max(200).optional().transform((v) => v || null),
});

export async function POST(request: NextRequest) {
  const me = await requireStaff();
  if (me instanceof NextResponse) return me;

  const parsed = createSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? "Буруу өгөгдөл");
  const { memberId, amount, note } = parsed.data;

  const member = await db
    .select({ id: schema.members.id })
    .from(schema.members)
    .where(eq(schema.members.id, memberId))
    .get();
  if (!member) return jsonError("Энэ хүн бүртгэлээс устсан байна", 404);

  // Always a new row: bonuses are recorded one by one, never added together.
  const [row] = await db
    .insert(schema.bonuses)
    .values({ memberId, amount, note, givenBy: me.id })
    .returning({ id: schema.bonuses.id });

  publish({ type: "bonus:created", memberId, bonusId: row.id });
  return NextResponse.json({ bonusId: row.id, member: await getMember(memberId) }, { status: 201 });
}
