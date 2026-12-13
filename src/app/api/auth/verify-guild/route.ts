import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { users } from "@/db/schema";
import { getEventSettings } from "@/lib/awards";
import {
  fetchDiscordUserGuildIds,
  getEffectiveGuildConfig,
} from "@/lib/discord";

export async function POST() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để kiểm tra tư cách thành viên." },
        { status: 401 }
      );
    }

    await ensureSchema();
    const settings = await getEventSettings();
    const config = getEffectiveGuildConfig(settings);

    if (!config.requiredGuildId) {
      return NextResponse.json({
        ok: true,
        required: false,
        isMember: true,
        needsReauth: false,
      });
    }

    const [userRow] = await db
      .select({
        id: users.id,
        discordAccessToken: users.discordAccessToken,
      })
      .from(users)
      .where(eq(users.id, session.user.id))
      .limit(1);

    if (!userRow?.discordAccessToken) {
      return NextResponse.json({
        ok: false,
        required: true,
        isMember: false,
        needsReauth: true,
        error:
          "Phiên đăng nhập hiện tại chưa có quyền kiểm tra danh sách server. Vui lòng đăng nhập lại bằng Discord.",
      });
    }

    const result = await fetchDiscordUserGuildIds(userRow.discordAccessToken);

    if (!result.ok) {
      if (result.reason === "UNAUTHORIZED") {
        return NextResponse.json({
          ok: false,
          required: true,
          isMember: false,
          needsReauth: true,
          error:
            "Phiên Discord đã hết hạn hoặc thiếu quyền xem server. Vui lòng đăng nhập lại bằng Discord.",
        });
      }
      if (result.reason === "RATE_LIMITED") {
        return NextResponse.json(
          {
            ok: false,
            required: true,
            isMember: false,
            needsReauth: false,
            error:
              "Bạn thao tác hơi nhanh, vui lòng đợi vài giây rồi kiểm tra lại.",
          },
          { status: 429 }
        );
      }
      return NextResponse.json(
        {
          ok: false,
          required: true,
          isMember: false,
          needsReauth: false,
          error: "Không thể kết nối Discord API để kiểm tra server.",
        },
        { status: 502 }
      );
    }

    const now = Date.now();
    await db
      .update(users)
      .set({
        discordGuildIds: JSON.stringify(result.guildIds),
        guildCheckedAt: now,
        updatedAt: now,
      })
      .where(eq(users.id, session.user.id));

    const isMember = result.guildIds.includes(config.requiredGuildId);

    return NextResponse.json({
      ok: true,
      required: true,
      isMember,
      needsReauth: false,
    });
  } catch (err) {
    console.error("POST /api/auth/verify-guild error:", err);
    return NextResponse.json(
      { error: "Đã xảy ra lỗi khi kiểm tra thành viên server." },
      { status: 500 }
    );
  }
}
