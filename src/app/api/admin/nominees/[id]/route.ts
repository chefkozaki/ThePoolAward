import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { categories, nominees } from "@/db/schema";
import { requireAdminSession } from "@/lib/awards";
import { normalizeDiscordUsername } from "@/lib/discord";

const updateNomineeSchema = z.object({
  categoryId: z.string().min(1).optional(),
  name: z.string().trim().min(1).max(120).optional(),
  subtitle: z.string().trim().max(160).optional(),
  description: z.string().trim().max(1000).optional(),
  imageUrl: z.string().trim().nullable().optional(),
  discordUsername: z.string().trim().max(64).nullable().optional(),
  externalUrl: z.string().trim().max(500).nullable().optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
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
    const parsed = updateNomineeSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Dữ liệu cập nhật đề cử không hợp lệ.",
        },
        { status: 400 }
      );
    }

    await ensureSchema();
    const [existing] = await db
      .select()
      .from(nominees)
      .where(eq(nominees.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy đề cử." },
        { status: 404 }
      );
    }

    const data = parsed.data;
    if (data.categoryId) {
      const [cat] = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.id, data.categoryId))
        .limit(1);
      if (!cat) {
        return NextResponse.json(
          { error: "Hạng mục đích không tồn tại." },
          { status: 404 }
        );
      }
    }

    const updated = {
      categoryId: data.categoryId ?? existing.categoryId,
      name: data.name ?? existing.name,
      subtitle: data.subtitle ?? existing.subtitle,
      description: data.description ?? existing.description,
      imageUrl:
        data.imageUrl !== undefined
          ? data.imageUrl || null
          : existing.imageUrl,
      discordUsername:
        data.discordUsername !== undefined
          ? normalizeDiscordUsername(data.discordUsername)
          : existing.discordUsername,
      externalUrl:
        data.externalUrl !== undefined
          ? data.externalUrl || null
          : existing.externalUrl,
      displayOrder: data.displayOrder ?? existing.displayOrder,
      updatedAt: Date.now(),
    };

    await db.update(nominees).set(updated).where(eq(nominees.id, id));

    return NextResponse.json({ nominee: { ...existing, ...updated } });
  } catch (err) {
    console.error("PATCH /api/admin/nominees/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể cập nhật đề cử." },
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
      .select({ id: nominees.id })
      .from(nominees)
      .where(eq(nominees.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy đề cử." },
        { status: 404 }
      );
    }

    await db.delete(nominees).where(eq(nominees.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/nominees/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể xóa đề cử." },
      { status: 500 }
    );
  }
}
