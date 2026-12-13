import { NextResponse } from "next/server";
import { count, countDistinct } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { categories, nominees, votes } from "@/db/schema";
import {
  computeCategoryStatistics,
  getEventSettings,
  getVotingWindowStatus,
  requireAdminSession,
} from "@/lib/awards";

export async function GET() {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    await ensureSchema();

    const [
      settings,
      [voteCountRow],
      [uniqueVoterRow],
      [catCountRow],
      [nomCountRow],
      allVotes,
      categoryStats,
    ] = await Promise.all([
      getEventSettings(),
      db.select({ total: count() }).from(votes),
      db.select({ total: countDistinct(votes.userId) }).from(votes),
      db.select({ total: count() }).from(categories),
      db.select({ total: count() }).from(nominees),
      db.select({ createdAt: votes.createdAt }).from(votes),
      computeCategoryStatistics(),
    ]);

    const totalVotes = Number(voteCountRow?.total ?? 0);
    const uniqueVoters = Number(uniqueVoterRow?.total ?? 0);
    const totalCategories = Number(catCountRow?.total ?? 0);
    const totalNominees = Number(nomCountRow?.total ?? 0);
    const publishedCategories = categoryStats.filter(
      (c) => c.status === "PUBLISHED"
    ).length;

    const completionRate =
      uniqueVoters > 0 && publishedCategories > 0
        ? Math.min(
            100,
            Math.round(
              (totalVotes / (uniqueVoters * publishedCategories)) * 1000
            ) / 10
          )
        : 0;

    // Build daily vote trend for the last 14 days
    const dailyMap = new Map<string, number>();
    const today = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dailyMap.set(key, 0);
    }

    for (const v of allVotes) {
      const key = new Date(v.createdAt).toISOString().slice(0, 10);
      if (dailyMap.has(key)) {
        dailyMap.set(key, (dailyMap.get(key) ?? 0) + 1);
      }
    }

    const dailyTrend = Array.from(dailyMap.entries()).map(([date, votesCount]) => ({
      date,
      label: date.slice(5).split("-").reverse().join("/"),
      votes: votesCount,
    }));

    return NextResponse.json({
      kpis: {
        totalVotes,
        uniqueVoters,
        totalCategories,
        publishedCategories,
        totalNominees,
        completionRate,
        votingStatus: getVotingWindowStatus(settings),
      },
      dailyTrend,
      categories: categoryStats,
    });
  } catch (err) {
    console.error("GET /api/admin/overview error:", err);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu tổng quan." },
      { status: 500 }
    );
  }
}
