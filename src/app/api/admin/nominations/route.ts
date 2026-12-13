import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import {
  categories,
  communityNominations,
  nominees,
  users,
} from "@/db/schema";
import { requireAdminSession } from "@/lib/awards";
import { normalizeDiscordUsername } from "@/lib/discord";

function getDuplicateKey(item: {
  categoryId: string;
  discordUsername: string | null;
  nomineeName: string;
}): string {
  const normDiscord = normalizeDiscordUsername(item.discordUsername);
  if (normDiscord) {
    return `${item.categoryId}::discord::${normDiscord}`;
  }
  const normName = item.nomineeName.trim().toLowerCase().replace(/\s+/g, " ");
  return `${item.categoryId}::name::${normName}`;
}

export async function GET(req: Request) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    await ensureSchema();
    const { searchParams } = new URL(req.url);
    const statusFilter = searchParams.get("status")?.trim() || null;
    const categoryIdFilter = searchParams.get("categoryId")?.trim() || null;

    const [allRows, catRows, userRows, officialNomRows] = await Promise.all([
      db
        .select()
        .from(communityNominations)
        .orderBy(desc(communityNominations.createdAt)),
      db
        .select({ id: categories.id, name: categories.name })
        .from(categories),
      db
        .select({
          id: users.id,
          discordUsername: users.discordUsername,
          discordDisplayName: users.discordDisplayName,
        })
        .from(users),
      db
        .select({
          id: nominees.id,
          categoryId: nominees.categoryId,
          name: nominees.name,
          discordUsername: nominees.discordUsername,
        })
        .from(nominees),
    ]);

    const catMap = new Map(catRows.map((c) => [c.id, c.name]));
    const userMap = new Map(userRows.map((u) => [u.id, u]));
    const officialNomMap = new Map(officialNomRows.map((n) => [n.id, n]));

    // Group PENDING nominations by duplicate key (same category + discordUsername or nomineeName)
    const pendingGroups = new Map<string, string[]>();
    for (const row of allRows) {
      if (row.status !== "PENDING") continue;
      const key = getDuplicateKey(row);
      const list = pendingGroups.get(key) ?? [];
      list.push(row.id);
      pendingGroups.set(key, list);
    }

    const counts = {
      ALL: allRows.length,
      PENDING: allRows.filter((r) => r.status === "PENDING").length,
      APPROVED: allRows.filter((r) => r.status === "APPROVED").length,
      MERGED: allRows.filter((r) => r.status === "MERGED").length,
      REJECTED: allRows.filter((r) => r.status === "REJECTED").length,
    };

    const filtered = allRows.filter((r) => {
      if (statusFilter && statusFilter !== "ALL" && r.status !== statusFilter) {
        return false;
      }
      if (
        categoryIdFilter &&
        categoryIdFilter !== "ALL" &&
        r.categoryId !== categoryIdFilter
      ) {
        return false;
      }
      return true;
    });

    const enriched = filtered.map((r) => {
      const submitter = userMap.get(r.submittedByUserId);
      const dupKey = getDuplicateKey(r);
      const matchingIds =
        r.status === "PENDING" ? (pendingGroups.get(dupKey) ?? [r.id]) : [];
      const otherDuplicateIds = matchingIds.filter((id) => id !== r.id);

      return {
        ...r,
        categoryName: catMap.get(r.categoryId) ?? "Không xác định",
        submittedByUsername: submitter?.discordUsername ?? "unknown",
        submittedByDisplayName: submitter?.discordDisplayName ?? "Thành viên",
        approvedNomineeName: r.approvedNomineeId
          ? officialNomMap.get(r.approvedNomineeId)?.name ?? null
          : null,
        duplicateGroupKey: dupKey,
        duplicateCount: matchingIds.length,
        otherDuplicateIds,
      };
    });

    return NextResponse.json({
      nominations: enriched,
      counts,
      categories: catRows,
      officialNominees: officialNomRows,
    });
  } catch (err) {
    console.error("GET /api/admin/nominations error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách đề cử cộng đồng." },
      { status: 500 }
    );
  }
}
