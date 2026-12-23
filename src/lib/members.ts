import { desc, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { BonusDTO, MemberDTO } from "./types";

const { members, bonuses, staff } = schema;

/** Escape LIKE wildcards so a typed % or _ is matched literally. */
function likePattern(text: string) {
  return `%${text.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

async function bonusesFor(memberIds: number[]): Promise<Map<number, BonusDTO[]>> {
  const byMember = new Map<number, BonusDTO[]>(memberIds.map((id) => [id, []]));
  if (memberIds.length === 0) return byMember;
  const rows = await db
    .select({
      id: bonuses.id,
      memberId: bonuses.memberId,
      amount: bonuses.amount,
      note: bonuses.note,
      createdAt: bonuses.createdAt,
      givenByName: staff.name,
    })
    .from(bonuses)
    .leftJoin(staff, eq(staff.id, bonuses.givenBy))
    .where(inArray(bonuses.memberId, memberIds))
    .orderBy(desc(bonuses.createdAt), desc(bonuses.id));
  for (const { memberId, createdAt, ...rest } of rows) {
    byMember.get(memberId)?.push({ ...rest, createdAt: createdAt.getTime() });
  }
  return byMember;
}

/**
 * Members whose name contains `query`.
 * With an empty query, returns the members who most recently got a bonus or were added.
 */
export async function searchMembers(query: string, limit = 30): Promise<MemberDTO[]> {
  const q = query.trim().toLowerCase();
  const lastActivity = sql`coalesce((select max(${bonuses.createdAt}) from ${bonuses} where ${bonuses.memberId} = ${members.id}), ${members.createdAt})`;

  const rows = await db
    .select({ id: members.id, name: members.name })
    .from(members)
    .where(q ? sql`${members.nameSearch} like ${likePattern(q)} escape '\\'` : undefined)
    // Names that start with the query come first, then the most recently active.
    .orderBy(
      ...(q ? [sql`case when ${members.nameSearch} like ${likePattern(q).slice(1)} escape '\\' then 0 else 1 end`] : []),
      desc(lastActivity),
    )
    .limit(limit);

  const map = await bonusesFor(rows.map((r) => r.id));
  return rows.map((r) => ({ ...r, bonuses: map.get(r.id) ?? [] }));
}

export async function getMember(id: number): Promise<MemberDTO | null> {
  const row = await db
    .select({ id: members.id, name: members.name })
    .from(members)
    .where(eq(members.id, id))
    .get();
  if (!row) return null;
  const map = await bonusesFor([id]);
  return { ...row, bonuses: map.get(id) ?? [] };
}

