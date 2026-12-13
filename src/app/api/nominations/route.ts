import { NextResponse } from "next/server";
import { and, count, desc, eq } from "drizzle-orm";
import crypto from "crypto";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import {
  categories,
  communityNominations,
  nominees,
} from "@/db/schema";
import { getEventSettings, getUserGuildAccess } from "@/lib/awards";
import { normalizeDiscordUsername } from "@/lib/discord";

const createNominationSchema = z.object({
  categoryId: z.string().min(1, "Vui lòng chọn hạng mục"),
  nomineeName: z
    .string()
    .trim()
    .min(2, "Tên đề cử tối thiểu 2 ký tự")
    .max(120),
  subtitle: z.string().trim().max(160).optional().default(""),
  reason: z
    .string()
    .trim()
    .min(5, "Vui lòng nhập lý do đề cử (tối thiểu 5 ký tự)")
    .max(1000),
  discordUsername: z.string().trim().max(64).nullable().optional(),
  imageUrl: z.string().trim().max(500000).nullable().optional(),
  externalUrl: z.string().trim().max(500).nullable().optional(),
});

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để xem đề cử đã gửi." },
        { status: 401 }
      );
    }

    await ensureSchema();
    const [rows, catRows, nomRows] = await Promise.all([
      db
        .select()
        .from(communityNominations)
        .where(eq(communityNominations.submittedByUserId, session.user.id))
        .orderBy(desc(communityNominations.createdAt)),
      db.select({ id: categories.id, name: categories.name, slug: categories.slug }).from(categories),
      db.select({ id: nominees.id, name: nominees.name }).from(nominees),
    ]);

    const catMap = new Map(catRows.map((c) => [c.id, c]));
    const nomMap = new Map(nomRows.map((n) => [n.id, n.name]));

    const enriched = rows.map((r) => ({
      ...r,
      categoryName: catMap.get(r.categoryId)?.name ?? "Hạng mục",
      categorySlug: catMap.get(r.categoryId)?.slug ?? null,
      approvedNomineeName: r.approvedNomineeId
        ? nomMap.get(r.approvedNomineeId) ?? null
        : null,
    }));

    return NextResponse.json({ nominations: enriched });
  } catch (err) {
    console.error("GET /api/nominations error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách đề cử của bạn." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập Discord để gửi đề cử." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = createNominationSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Thông tin đề cử không hợp lệ.",
        },
        { status: 400 }
      );
    }

    await ensureSchema();
    const settings = await getEventSettings();

    const guildAccess = await getUserGuildAccess(session.user.id, settings);
    if (guildAccess.required && !guildAccess.isMember) {
      return NextResponse.json(
        {
          error: `Chỉ thành viên server ${guildAccess.requiredGuildName} mới có thể gửi đề cử.`,
          code: "GUILD_MEMBERSHIP_REQUIRED",
          inviteUrl: guildAccess.discordInviteUrl,
        },
        { status: 403 }
      );
    }

    const isDeadlinePassed = Boolean(
      settings.nominationsEndAt && Date.now() > settings.nominationsEndAt
    );
    if (!settings.nominationsOpen || isDeadlinePassed) {
      return NextResponse.json(
        { error: "Cổng nhận đề cử từ cộng đồng hiện đã đóng." },
        { status: 403 }
      );
    }

    const data = parsed.data;
    const [cat] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, data.categoryId))
      .limit(1);

    if (!cat || cat.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: "Hạng mục không tồn tại hoặc chưa mở nhận đề cử." },
        { status: 404 }
      );
    }

    // Anti-spam: limit max 5 submissions per category per user
    const [existingCount] = await db
      .select({ total: count() })
      .from(communityNominations)
      .where(
        and(
          eq(communityNominations.submittedByUserId, session.user.id),
          eq(communityNominations.categoryId, data.categoryId)
        )
      );

    if (Number(existingCount?.total ?? 0) >= 5) {
      return NextResponse.json(
        {
          error:
            "Bạn đã gửi tối đa 5 đề cử cho hạng mục này. Cảm ơn đóng góp của bạn!",
        },
        { status: 429 }
      );
    }

    const now = Date.now();
    const newNomination = {
      id: crypto.randomUUID(),
      categoryId: data.categoryId,
      submittedByUserId: session.user.id,
      nomineeName: data.nomineeName,
      subtitle: data.subtitle,
      reason: data.reason,
      discordUsername: normalizeDiscordUsername(data.discordUsername),
      imageUrl: data.imageUrl?.trim() || null,
      externalUrl: data.externalUrl?.trim() || null,
      status: "PENDING" as const,
      approvedNomineeId: null,
      adminNote: null,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(communityNominations).values(newNomination);

    return NextResponse.json({ nomination: newNomination }, { status: 201 });
  } catch (err) {
    console.error("POST /api/nominations error:", err);
    return NextResponse.json(
      { error: "Không thể gửi đề cử. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
