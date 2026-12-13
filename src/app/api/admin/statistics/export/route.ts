import { NextResponse } from "next/server";
import { computeCategoryStatistics, requireAdminSession } from "@/lib/awards";

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: Request) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(req.url);
    const categoryId = searchParams.get("categoryId")?.trim() || undefined;

    const statistics = await computeCategoryStatistics(categoryId);

    const headers = [
      "Hạng mục",
      "Nhóm",
      "Trạng thái",
      "Thứ hạng",
      "Đề cử",
      "Phụ đề",
      "Discord Username",
      "Số phiếu",
      "Tỷ lệ (%)",
      "Người thắng cuộc",
    ];

    const lines = [headers.map(escapeCsvCell).join(",")];

    for (const cat of statistics) {
      if (cat.nominees.length === 0) {
        lines.push(
          [
            cat.name,
            cat.groupName,
            cat.status,
            "-",
            "(Chưa có đề cử)",
            "",
            "",
            0,
            0,
            "Không",
          ]
            .map(escapeCsvCell)
            .join(",")
        );
        continue;
      }

      for (const nom of cat.nominees) {
        lines.push(
          [
            cat.name,
            cat.groupName,
            cat.status,
            nom.rank,
            nom.name,
            nom.subtitle,
            nom.discordUsername ? `@${nom.discordUsername}` : "",
            nom.voteCount,
            nom.percentage,
            nom.isWinner ? "Có" : "Không",
          ]
            .map(escapeCsvCell)
            .join(",")
        );
      }
    }

    const csvContent = "\uFEFF" + lines.join("\r\n");
    const fileName = categoryId
      ? `the-pool-award-stats-${statistics[0]?.slug || categoryId}.csv`
      : "the-pool-award-all-statistics.csv";

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${fileName}"`,
      },
    });
  } catch (err) {
    console.error("GET /api/admin/statistics/export error:", err);
    return NextResponse.json(
      { error: "Không thể xuất file CSV thống kê." },
      { status: 500 }
    );
  }
}
