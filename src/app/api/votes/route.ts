import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import crypto from "crypto";
import { z } from "zod";
import { auth } from "@/auth";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { categories, nominees, votes } from "@/db/schema";
import {
  getEventSettings,
  getUserGuildAccess,
  getVotingWindowStatus,
} from "@/lib/awards";
import { isSelfVote } from "@/lib/discord";

const voteSchema = z.object({
  categoryId: z.string().min(1, "Thiếu mã hạng mục"),
  nomineeId: z.string().min(1, "Thiếu mã đề cử"),
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Vui lòng đăng nhập bằng Discord để bình chọn." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = voteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu bình chọn không hợp lệ." },
        { status: 400 }
      );
    }

    const { categoryId, nomineeId } = parsed.data;
    await ensureSchema();

    const settings = await getEventSettings();
    const guildAccess = await getUserGuildAccess(session.user.id, settings);

    if (guildAccess.required && !guildAccess.isMember) {
      return NextResponse.json(
        {
          error: `Chỉ thành viên server ${guildAccess.requiredGuildName} mới có thể bình chọn.`,
          code: "GUILD_MEMBERSHIP_REQUIRED",
          inviteUrl: guildAccess.discordInviteUrl,
        },
        { status: 403 }
      );
    }

    const votingStatus = getVotingWindowStatus(settings);

    if (votingStatus === "UPCOMING") {
      return NextResponse.json(
        { error: "Cổng bình chọn chưa mở." },
        { status: 403 }
      );
    }
    if (votingStatus === "CLOSED") {
      return NextResponse.json(
        { error: "Cổng bình chọn đã đóng." },
        { status: 403 }
      );
    }

    const [category] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, categoryId))
      .limit(1);

    if (!category) {
      return NextResponse.json(
        { error: "Không tìm thấy hạng mục." },
        { status: 404 }
      );
    }

    if (category.status !== "PUBLISHED") {
      return NextResponse.json(
        { error: "Hạng mục này hiện không mở bình chọn." },
        { status: 403 }
      );
    }

    const [nominee] = await db
      .select()
      .from(nominees)
      .where(
        and(eq(nominees.id, nomineeId), eq(nominees.categoryId, categoryId))
      )
      .limit(1);

    if (!nominee) {
      return NextResponse.json(
        { error: "Đề cử không thuộc hạng mục này." },
        { status: 404 }
      );
    }

    if (isSelfVote(session.user.discordUsername, nominee.discordUsername)) {
      return NextResponse.json(
        {
          error:
            "Bạn không thể tự bình chọn cho bản thân ở hạng mục này.",
          code: "SELF_VOTE_FORBIDDEN",
        },
        { status: 403 }
      );
    }

    const [existingVote] = await db
      .select()
      .from(votes)
      .where(
        and(
          eq(votes.userId, session.user.id),
          eq(votes.categoryId, categoryId)
        )
      )
      .limit(1);

    const now = Date.now();

    if (existingVote) {
      if (!settings.allowVoteChange) {
        return NextResponse.json(
          { error: "Ban Tổ Chức đã khóa tính năng đổi phiếu bình chọn." },
          { status: 403 }
        );
      }

      if (existingVote.nomineeId === nomineeId) {
        return NextResponse.json({
          ok: true,
          vote: existingVote,
          updated: false,
        });
      }

      await db
        .update(votes)
        .set({
          nomineeId,
          updatedAt: now,
        })
        .where(eq(votes.id, existingVote.id));

      return NextResponse.json({
        ok: true,
        vote: { ...existingVote, nomineeId, updatedAt: now },
        updated: true,
      });
    }

    const newVote = {
      id: crypto.randomUUID(),
      userId: session.user.id,
      categoryId,
      nomineeId,
      createdAt: now,
      updatedAt: now,
    };

    await db.insert(votes).values(newVote);

    return NextResponse.json({
      ok: true,
      vote: newVote,
      updated: false,
    });
  } catch (err) {
    console.error("POST /api/votes error:", err);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi ghi nhận bình chọn." },
      { status: 500 }
    );
  }
}
