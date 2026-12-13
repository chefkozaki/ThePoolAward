import { NextResponse } from "next/server";
import { asc, count, eq } from "drizzle-orm";
import crypto from "crypto";
import { z } from "zod";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { categories, nominees, votes } from "@/db/schema";
import { requireAdminSession } from "@/lib/awards";
import { normalizeDiscordUsername } from "@/lib/discord";

const createNomineeSchema = z.object({
  categoryId: z.string().min(1, "Vui lòng chọn hạng mục"),
  name: z.string().trim().min(1, "Tên đề cử không được để trống").max(120),
  subtitle: z.string().trim().max(160).optional().default(""),
  description: z.string().trim().max(1000).optional().default(""),
  imageUrl: z.string().trim().nullable().optional(),
  discordUsername: z.string().trim().max(64).nullable().optional(),
  externalUrl: z.string().trim().max(500).nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).optional().default(0),
});

export async function GET(req: Request) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    await ensureSchema();
    const { searchParams } = new URL(req.url);
    const categoryId = searchParams.get("categoryId")?.trim() || null;

    const [nomRows, catRows, voteCounts] = await Promise.all([
      categoryId
        ? db
            .select()
            .from(nominees)
            .where(eq(nominees.categoryId, categoryId))
            .orderBy(asc(nominees.displayOrder), asc(nominees.createdAt))
        : db
            .select()
            .from(nominees)
            .orderBy(asc(nominees.displayOrder), asc(nominees.createdAt)),
      db.select({ id: categories.id, name: categories.name }).from(categories),
      db
        .select({ nomineeId: votes.nomineeId, total: count() })
        .from(votes)
        .groupBy(votes.nomineeId),
    ]);

    const catMap = new Map(catRows.map((c) => [c.id, c.name]));
    const voteMap = new Map(
      voteCounts.map((v) => [v.nomineeId, Number(v.total)])
    );

    const enriched = nomRows.map((n) => ({
      ...n,
      categoryName: catMap.get(n.categoryId) ?? "Không xác định",
      voteCount: voteMap.get(n.id) ?? 0,
    }));

    return NextResponse.json({ nominees: enriched });
  } catch (err) {
    console.error("GET /api/admin/nominees error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách đề cử." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = createNomineeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Dữ liệu đề cử không hợp lệ.",
        },
        { status: 400 }
      );
    }

    await ensureSchema();
    const data = parsed.data;

    const [cat] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, data.categoryId))
      .limit(1);

    if (!cat) {
      return NextResponse.json(
        { error: "Hạng mục không tồn tại." },
        { status: 404 }
      );
    }

    const now = Date.now();
    const newNominee = {
      id: crypto.randomUUID(),
      categoryId: data.categoryId,
      name: data.name,
      subtitle: data.subtitle,
      description: data.description,
      imageUrl: data.imageUrl || null,
      discordUsername: normalizeDiscordUsername(data.discordUsername),
      externalUrl: data.externalUrl || null,
      displayOrder: data.displayOrder,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(nominees).values(newNominee);

    return NextResponse.json({ nominee: newNominee }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/nominees error:", err);
    return NextResponse.json(
      { error: "Không thể thêm đề cử mới." },
      { status: 500 }
    );
  }
}
