import { NextResponse } from "next/server";
import { asc, count, eq } from "drizzle-orm";
import crypto from "crypto";
import { z } from "zod";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { categories, nominees, votes } from "@/db/schema";
import { requireAdminSession } from "@/lib/awards";
import { slugify } from "@/lib/utils";

const createCategorySchema = z.object({
  name: z.string().trim().min(2, "Tên hạng mục tối thiểu 2 ký tự").max(120),
  slug: z.string().trim().optional(),
  description: z.string().trim().max(1000).optional().default(""),
  groupName: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .optional()
    .default("Hạng mục Chính"),
  coverImage: z.string().trim().nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).optional().default(0),
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED"]).optional().default("PUBLISHED"),
});

export async function GET() {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    await ensureSchema();

    const [catRows, nomCounts, voteCounts] = await Promise.all([
      db
        .select()
        .from(categories)
        .orderBy(asc(categories.displayOrder), asc(categories.createdAt)),
      db
        .select({ categoryId: nominees.categoryId, total: count() })
        .from(nominees)
        .groupBy(nominees.categoryId),
      db
        .select({ categoryId: votes.categoryId, total: count() })
        .from(votes)
        .groupBy(votes.categoryId),
    ]);

    const nomMap = new Map(
      nomCounts.map((r) => [r.categoryId, Number(r.total)])
    );
    const voteMap = new Map(
      voteCounts.map((r) => [r.categoryId, Number(r.total)])
    );

    const enriched = catRows.map((c) => ({
      ...c,
      nomineeCount: nomMap.get(c.id) ?? 0,
      voteCount: voteMap.get(c.id) ?? 0,
    }));

    return NextResponse.json({ categories: enriched });
  } catch (err) {
    console.error("GET /api/admin/categories error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách hạng mục." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = createCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Dữ liệu hạng mục không hợp lệ.",
        },
        { status: 400 }
      );
    }

    await ensureSchema();
    const data = parsed.data;
    const baseSlug = slugify(data.slug || data.name) || `category-${Date.now()}`;

    const existingSlug = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.slug, baseSlug))
      .limit(1);

    const finalSlug =
      existingSlug.length > 0
        ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
        : baseSlug;

    const now = Date.now();
    const newCategory = {
      id: crypto.randomUUID(),
      name: data.name,
      slug: finalSlug,
      description: data.description,
      groupName: data.groupName,
      coverImage: data.coverImage || null,
      displayOrder: data.displayOrder,
      status: data.status,
      winnerNomineeId: null,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(categories).values(newCategory);

    return NextResponse.json({ category: newCategory }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/categories error:", err);
    return NextResponse.json(
      { error: "Không thể tạo hạng mục mới." },
      { status: 500 }
    );
  }
}
