import { NextResponse } from "next/server";
import { and, count, eq, inArray } from "drizzle-orm";
import crypto from "crypto";
import { z } from "zod";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { communityNominations, nominees } from "@/db/schema";
import { requireAdminSession } from "@/lib/awards";
import { normalizeDiscordUsername } from "@/lib/discord";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("APPROVE"),
    nomineeName: z.string().trim().min(1).max(120).optional(),
    subtitle: z.string().trim().max(160).optional(),
    description: z.string().trim().max(1000).optional(),
    discordUsername: z.string().trim().max(64).nullable().optional(),
    imageUrl: z.string().trim().max(500000).nullable().optional(),
    externalUrl: z.string().trim().max(500).nullable().optional(),
    mergeDuplicateIds: z.array(z.string()).optional().default([]),
  }),
  z.object({
    action: z.literal("MERGE"),
    targetNomineeId: z.string().min(1, "Vui lòng chọn đề cử chính thức đích"),
    appendReason: z.boolean().optional().default(false),
    mergeDuplicateIds: z.array(z.string()).optional().default([]),
  }),
  z.object({
    action: z.literal("REJECT"),
    adminNote: z.string().trim().max(500).nullable().optional(),
  }),
]);

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await req.json().catch(() => null);
    const parsed = actionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Dữ liệu xử lý đề cử không hợp lệ.",
        },
        { status: 400 }
      );
    }

    await ensureSchema();
    const [nomination] = await db
      .select()
      .from(communityNominations)
      .where(eq(communityNominations.id, id))
      .limit(1);

    if (!nomination) {
      return NextResponse.json(
        { error: "Không tìm thấy đề cử cộng đồng." },
        { status: 404 }
      );
    }

    const now = Date.now();
    const data = parsed.data;

    if (data.action === "APPROVE") {
      const [catCount] = await db
        .select({ total: count() })
        .from(nominees)
        .where(eq(nominees.categoryId, nomination.categoryId));

      const newNominee = {
        id: crypto.randomUUID(),
        categoryId: nomination.categoryId,
        name: data.nomineeName || nomination.nomineeName,
        subtitle:
          data.subtitle !== undefined ? data.subtitle : nomination.subtitle,
        description:
          data.description !== undefined ? data.description : nomination.reason,
        imageUrl:
          data.imageUrl !== undefined
            ? data.imageUrl || null
            : nomination.imageUrl,
        discordUsername:
          data.discordUsername !== undefined
            ? normalizeDiscordUsername(data.discordUsername)
            : nomination.discordUsername,
        externalUrl:
          data.externalUrl !== undefined
            ? data.externalUrl || null
            : nomination.externalUrl,
        displayOrder: Number(catCount?.total ?? 0) + 1,
        createdAt: now,
        updatedAt: now,
      };

      await db.insert(nominees).values(newNominee);

      await db
        .update(communityNominations)
        .set({
          status: "APPROVED",
          approvedNomineeId: newNominee.id,
          updatedAt: now,
        })
        .where(eq(communityNominations.id, id));

      const duplicateIds = data.mergeDuplicateIds.filter((d) => d !== id);
      if (duplicateIds.length > 0) {
        await db
          .update(communityNominations)
          .set({
            status: "MERGED",
            approvedNomineeId: newNominee.id,
            adminNote: "Đã gộp tự động cùng đề cử trùng lặp",
            updatedAt: now,
          })
          .where(
            and(
              inArray(communityNominations.id, duplicateIds),
              eq(communityNominations.categoryId, nomination.categoryId)
            )
          );
      }

      return NextResponse.json({
        ok: true,
        nominee: newNominee,
        mergedCount: duplicateIds.length,
      });
    }

    if (data.action === "MERGE") {
      const [targetNominee] = await db
        .select()
        .from(nominees)
        .where(
          and(
            eq(nominees.id, data.targetNomineeId),
            eq(nominees.categoryId, nomination.categoryId)
          )
        )
        .limit(1);

      if (!targetNominee) {
        return NextResponse.json(
          { error: "Đề cử đích không tồn tại trong cùng hạng mục." },
          { status: 404 }
        );
      }

      const idsToMerge = Array.from(
        new Set([id, ...data.mergeDuplicateIds])
      );

      await db
        .update(communityNominations)
        .set({
          status: "MERGED",
          approvedNomineeId: targetNominee.id,
          adminNote: `Đã gộp vào đề cử "${targetNominee.name}"`,
          updatedAt: now,
        })
        .where(
          and(
            inArray(communityNominations.id, idsToMerge),
            eq(communityNominations.categoryId, nomination.categoryId)
          )
        );

      if (
        data.appendReason &&
        nomination.reason &&
        !targetNominee.description.includes(nomination.reason)
      ) {
        const nextDescription = targetNominee.description
          ? `${targetNominee.description}\n\n• Đóng góp cộng đồng: ${nomination.reason}`
          : nomination.reason;
        await db
          .update(nominees)
          .set({
            description: nextDescription.slice(0, 1000),
            updatedAt: now,
          })
          .where(eq(nominees.id, targetNominee.id));
      }

      return NextResponse.json({
        ok: true,
        targetNomineeId: targetNominee.id,
        mergedCount: idsToMerge.length,
      });
    }

    // REJECT
    await db
      .update(communityNominations)
      .set({
        status: "REJECTED",
        adminNote: data.adminNote?.trim() || null,
        updatedAt: now,
      })
      .where(eq(communityNominations.id, id));

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("PATCH /api/admin/nominations/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể xử lý đề cử cộng đồng." },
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
      .select({ id: communityNominations.id })
      .from(communityNominations)
      .where(eq(communityNominations.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy đề cử cộng đồng." },
        { status: 404 }
      );
    }

    await db
      .delete(communityNominations)
      .where(eq(communityNominations.id, id));
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("DELETE /api/admin/nominations/[id] error:", err);
    return NextResponse.json(
      { error: "Không thể xóa đề cử cộng đồng." },
      { status: 500 }
    );
  }
}
