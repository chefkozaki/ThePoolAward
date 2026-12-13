import { NextResponse } from "next/server";
import { countDistinct } from "drizzle-orm";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { votes } from "@/db/schema";
import { computeCategoryStatistics, requireAdminSession } from "@/lib/awards";

export async function GET(req: Request) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    await ensureSchema();
    const { searchParams } = new URL(req.url);
    const categoryId = searchParams.get("categoryId")?.trim() || undefined;

    const [statistics, [uniqueRow]] = await Promise.all([
      computeCategoryStatistics(categoryId),
      db.select({ total: countDistinct(votes.userId) }).from(votes),
    ]);

    const totalUniqueVoters = Number(uniqueRow?.total ?? 0);

    return NextResponse.json({
      totalUniqueVoters,
      statistics: statistics.map((cat) => ({
        ...cat,
        participationRate:
          totalUniqueVoters > 0
            ? Math.min(
                100,
                Math.round((cat.totalVotes / totalUniqueVoters) * 1000) / 10
              )
            : 0,
      })),
    });
  } catch (err) {
    console.error("GET /api/admin/statistics error:", err);
    return NextResponse.json(
      { error: "Không thể tải số liệu thống kê." },
      { status: 500 }
    );
  }
}
