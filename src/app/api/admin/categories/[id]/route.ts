import { NextResponse } from "next/server";
import { and, eq, ne } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { categories, nominees } from "@/db/schema";
import { requireAdminSession } from "@/lib/awards";
import { slugify } from "@/lib/utils";

const updateCategorySchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  slug: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(1000).optional(),
  groupName: z.string().trim().min(1).max(80).optional(),
  coverImage: z.string().trim().nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
  status: z.enum(["DRAFT", "PUBLISHED", "CLOSED"]).optional(),
  winnerNomineeId: z.string().trim().nullable().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = updateCategorySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Dữ liệu cập nhật không hợp lệ.",
        },
        { status: 400 }
      );
    }

    await ensureSchema();
    const [existing] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy hạng mục." },
        { status: 404 }
      );
    }

    const data = parsed.data;
    let nextSlug = existing.slug;
    if (data.slug !== undefined) {
      const candidate = slugify(data.slug);
      if (!candidate) {
        return NextResponse.json(
          { error: "Slug không hợp lệ." },
          { status: 400 }
        );
      }
      const conflict = await db
        .select({ id: categories.id })
        .from(categories)
        .where(and(eq(categories.slug, candidate), ne(categories.id, id)))
        .limit(1);
      if (conflict.length > 0) {
        return NextResponse.json(
          { error: "Slug này đã được sử dụng bởi hạng mục khác." },
          { status: 409 }
        );
      }
      nextSlug = candidate;
    }

    if (data.winnerNomineeId) {
      const [nom] = await db
        .select({ id: nominees.id })
        .from(nominees)
        .where(
          and(
            eq(nominees.id, data.winnerNomineeId),
            eq(nominees.categoryId, id)
          )
        )
        .limit(1);
      if (!nom) {
        return NextResponse.json(
          { error: "Người chiến thắng không thuộc hạng mục này." },
          { status: 400 }
        );
      }
    }

    const updated = {
      name: data.name ?? existing.name,
      slug: nextSlug,
      description: data.description ?? existing.description,
      groupName: data.groupName ?? existing.groupName,
      coverImage:
        data.coverImage !== undefined
          ? data.coverImage || null
          : existing.coverImage,
      displayOrder: data.displayOrder ?? existing.displayOrder,
      status: data.status ?? existing.status,
      winnerNomineeId:
        data.winnerNomineeId !== undefined
          ? data.winnerNomineeId || null
          : existing.winnerNomineeId,
      updatedAt: Date.now(),
    };

    await db.update(categories).set(updated).where(eq(categories.id, id));

    return NextResponse.json({ category: { ...existing, ...updated } });
  } catch (err) {
    console.error("PATCH /api/admin/categories/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật hạng mục." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    await ensureSchema();

    const [existing] = await db
      .select({ id: categories.id })
      .from(categories)
      .where(eq(categories.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy hạng mục." },
        { status: 404 }
      );
    }

    await db.delete(categories).where(eq(categories.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/categories/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể xóa hạng mục." },
      { status: 500 }
    );
  }
}
