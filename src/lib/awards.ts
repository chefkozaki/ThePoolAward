import { asc, count, desc, eq, inArray } from "drizzle-orm";
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import {
  categories,
  eventSettings,
  nominees,
  users,
  votes,
  type CategoryRow,
  type EventSettingRow,
  type NomineeRow,
} from "@/db/schema";
import { getEffectiveGuildConfig, parseStoredGuildIds } from "@/lib/discord";

export type VotingWindowStatus = "UPCOMING" | "OPEN" | "CLOSED";

export function getVotingWindowStatus(
  settings: Pick<EventSettingRow, "votingStartAt" | "votingEndAt">,
  now = Date.now()
): VotingWindowStatus {
  if (settings.votingStartAt && now < settings.votingStartAt) {
    return "UPCOMING";
  }
  if (settings.votingEndAt && now > settings.votingEndAt) {
    return "CLOSED";
  }
  return "OPEN";
}

export async function getEventSettings(): Promise<EventSettingRow> {
  await ensureSchema();
  const rows = await db
    .select()
    .from(eventSettings)
    .where(eq(eventSettings.id, 1))
    .limit(1);
  return rows[0];
}

export interface PublicCategoryWithNominees extends CategoryRow {
  nominees: NomineeRow[];
  votedNomineeId: string | null;
}

export async function getPublicCategoriesWithNominees(
  userId?: string | null,
  showWinners?: boolean
): Promise<PublicCategoryWithNominees[]> {
  await ensureSchema();

  const allowedStatuses: Array<"PUBLISHED" | "CLOSED"> = showWinners
    ? ["PUBLISHED", "CLOSED"]
    : ["PUBLISHED"];

  const categoryRows = await db
    .select()
    .from(categories)
    .where(inArray(categories.status, allowedStatuses))
    .orderBy(asc(categories.displayOrder), asc(categories.createdAt));

  if (categoryRows.length === 0) return [];

  const categoryIds = categoryRows.map((c) => c.id);
  const nomineeRows = await db
    .select()
    .from(nominees)
    .where(inArray(nominees.categoryId, categoryIds))
    .orderBy(asc(nominees.displayOrder), asc(nominees.createdAt));

  const userVotesMap = new Map<string, string>();
  if (userId) {
    const userVotes = await db
      .select({
        categoryId: votes.categoryId,
        nomineeId: votes.nomineeId,
      })
      .from(votes)
      .where(eq(votes.userId, userId));

    for (const v of userVotes) {
      userVotesMap.set(v.categoryId, v.nomineeId);
    }
  }

  const nomineesByCategory = new Map<string, NomineeRow[]>();
  for (const nom of nomineeRows) {
    const list = nomineesByCategory.get(nom.categoryId) ?? [];
    list.push(nom);
    nomineesByCategory.set(nom.categoryId, list);
  }

  return categoryRows.map((cat) => ({
    ...cat,
    nominees: nomineesByCategory.get(cat.id) ?? [],
    votedNomineeId: userVotesMap.get(cat.id) ?? null,
  }));
}

export interface NomineeStat {
  nomineeId: string;
  name: string;
  subtitle: string;
  imageUrl: string | null;
  discordUsername: string | null;
  voteCount: number;
  percentage: number;
  rank: number;
  isWinner: boolean;
}

export interface CategoryStatistic {
  categoryId: string;
  name: string;
  slug: string;
  groupName: string;
  status: "DRAFT" | "PUBLISHED" | "CLOSED";
  winnerNomineeId: string | null;
  totalVotes: number;
  nomineeCount: number;
  nominees: NomineeStat[];
}

export async function computeCategoryStatistics(
  filterCategoryId?: string
): Promise<CategoryStatistic[]> {
  await ensureSchema();

  const categoryRows = filterCategoryId
    ? await db
        .select()
        .from(categories)
        .where(eq(categories.id, filterCategoryId))
        .orderBy(asc(categories.displayOrder))
    : await db
        .select()
        .from(categories)
        .orderBy(asc(categories.displayOrder), asc(categories.createdAt));

  if (categoryRows.length === 0) return [];

  const categoryIds = categoryRows.map((c) => c.id);

  const nomineeRows = await db
    .select()
    .from(nominees)
    .where(inArray(nominees.categoryId, categoryIds))
    .orderBy(asc(nominees.displayOrder), asc(nominees.createdAt));

  const voteCounts = await db
    .select({
      nomineeId: votes.nomineeId,
      total: count(),
    })
    .from(votes)
    .where(inArray(votes.categoryId, categoryIds))
    .groupBy(votes.nomineeId);

  const voteCountMap = new Map<string, number>();
  for (const row of voteCounts) {
    voteCountMap.set(row.nomineeId, Number(row.total));
  }

  const nomineesByCat = new Map<string, NomineeRow[]>();
  for (const nom of nomineeRows) {
    const arr = nomineesByCat.get(nom.categoryId) ?? [];
    arr.push(nom);
    nomineesByCat.set(nom.categoryId, arr);
  }

  return categoryRows.map((cat) => {
    const catNominees = nomineesByCat.get(cat.id) ?? [];
    const totalVotes = catNominees.reduce(
      (sum, n) => sum + (voteCountMap.get(n.id) ?? 0),
      0
    );

    const sorted = [...catNominees].sort((a, b) => {
      const diff = (voteCountMap.get(b.id) ?? 0) - (voteCountMap.get(a.id) ?? 0);
      if (diff !== 0) return diff;
      return a.displayOrder - b.displayOrder;
    });

    const stats: NomineeStat[] = sorted.map((nom, index) => {
      const vCount = voteCountMap.get(nom.id) ?? 0;
      const pct =
        totalVotes > 0 ? Math.round((vCount / totalVotes) * 1000) / 10 : 0;
      return {
        nomineeId: nom.id,
        name: nom.name,
        subtitle: nom.subtitle,
        imageUrl: nom.imageUrl,
        discordUsername: nom.discordUsername,
        voteCount: vCount,
        percentage: pct,
        rank: index + 1,
        isWinner: cat.winnerNomineeId === nom.id,
      };
    });

    return {
      categoryId: cat.id,
      name: cat.name,
      slug: cat.slug,
      groupName: cat.groupName,
      status: cat.status,
      winnerNomineeId: cat.winnerNomineeId,
      totalVotes,
      nomineeCount: catNominees.length,
      nominees: stats,
    };
  });
}

export async function requireAdminSession() {
  const session = await auth();
  if (!session?.user) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Bạn cần đăng nhập để thực hiện thao tác này." },
        { status: 401 }
      ),
    };
  }
  if (session.user.role !== "ADMIN") {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Bạn không có quyền quản trị viên." },
        { status: 403 }
      ),
    };
  }
  return { session, errorResponse: null };
}

export async function getAllCategoriesDesc() {
  await ensureSchema();
  return db
    .select()
    .from(categories)
    .orderBy(asc(categories.displayOrder), desc(categories.createdAt));
}

export interface UserGuildAccess {
  required: boolean;
  isMember: boolean;
  hasAccessToken: boolean;
  hasGuildData: boolean;
  guildCheckedAt: number | null;
  requiredGuildId: string | null;
  requiredGuildName: string;
  discordInviteUrl: string | null;
}

export async function getUserGuildAccess(
  userId: string | null | undefined,
  settings: EventSettingRow
): Promise<UserGuildAccess> {
  const config = getEffectiveGuildConfig(settings);

  if (!config.requiredGuildId) {
    return {
      required: false,
      isMember: true,
      hasAccessToken: false,
      hasGuildData: false,
      guildCheckedAt: null,
      ...config,
    };
  }

  if (!userId) {
    return {
      required: true,
      isMember: false,
      hasAccessToken: false,
      hasGuildData: false,
      guildCheckedAt: null,
      ...config,
    };
  }

  await ensureSchema();
  const [userRow] = await db
    .select({
      discordAccessToken: users.discordAccessToken,
      discordGuildIds: users.discordGuildIds,
      guildCheckedAt: users.guildCheckedAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!userRow) {
    return {
      required: true,
      isMember: false,
      hasAccessToken: false,
      hasGuildData: false,
      guildCheckedAt: null,
      ...config,
    };
  }

  const guildIds = parseStoredGuildIds(userRow.discordGuildIds);
  return {
    required: true,
    isMember: guildIds.includes(config.requiredGuildId),
    hasAccessToken: Boolean(userRow.discordAccessToken),
    hasGuildData: userRow.discordGuildIds !== null,
    guildCheckedAt: userRow.guildCheckedAt ?? null,
    ...config,
  };
}
