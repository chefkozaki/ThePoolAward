import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { eventSettings } from "@/db/schema";
import { getEventSettings, requireAdminSession } from "@/lib/awards";

const updateSettingsSchema = z.object({
  title: z.string().trim().min(2).max(120),
  subtitle: z.string().trim().min(2).max(200),
  year: z.coerce.number().int().min(2020).max(2100),
  heroDescription: z.string().trim().min(5).max(1000),
  votingStartAt: z.number().nullable().optional(),
  votingEndAt: z.number().nullable().optional(),
  allowVoteChange: z.boolean(),
  showWinners: z.boolean(),
  nominationsOpen: z.boolean().optional().default(true),
  nominationsEndAt: z.number().nullable().optional(),
  rulesMarkdown: z.string().trim().min(5).max(5000),
  requiredGuildId: z.string().trim().max(40).nullable().optional(),
  requiredGuildName: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .optional()
    .default("INTERPOOL"),
  discordInviteUrl: z.string().trim().max(300).nullable().optional(),
});

export async function GET() {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    const settings = await getEventSettings();
    return NextResponse.json({
      settings: {
        ...settings,
        allowVoteChange: Boolean(settings.allowVoteChange),
        showWinners: Boolean(settings.showWinners),
        nominationsOpen: Boolean(settings.nominationsOpen),
      },
    });
  } catch (err) {
    console.error("GET /api/admin/settings error:", err);
    return NextResponse.json(
      { error: "Không thể tải cài đặt giải thưởng." },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  const { errorResponse } = await requireAdminSession();
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json().catch(() => null);
    const parsed = updateSettingsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Thông tin cài đặt không hợp lệ.",
        },
        { status: 400 }
      );
    }

    await ensureSchema();
    const data = parsed.data;
    if (
      data.votingStartAt &&
      data.votingEndAt &&
      data.votingStartAt >= data.votingEndAt
    ) {
      return NextResponse.json(
        { error: "Thời gian kết thúc phải sau thời gian bắt đầu." },
        { status: 400 }
      );
    }

    const updated = {
      title: data.title,
      subtitle: data.subtitle,
      year: data.year,
      heroDescription: data.heroDescription,
      votingStartAt: data.votingStartAt ?? null,
      votingEndAt: data.votingEndAt ?? null,
      allowVoteChange: data.allowVoteChange ? 1 : 0,
      showWinners: data.showWinners ? 1 : 0,
      nominationsOpen: data.nominationsOpen ? 1 : 0,
      nominationsEndAt: data.nominationsEndAt ?? null,
      rulesMarkdown: data.rulesMarkdown,
      requiredGuildId: data.requiredGuildId?.trim() || null,
      requiredGuildName: data.requiredGuildName?.trim() || "INTERPOOL",
      discordInviteUrl: data.discordInviteUrl?.trim() || null,
      updatedAt: Date.now(),
    };

    await db
      .update(eventSettings)
      .set(updated)
      .where(eq(eventSettings.id, 1));

    return NextResponse.json({
      settings: {
        id: 1,
        ...updated,
        allowVoteChange: Boolean(updated.allowVoteChange),
        showWinners: Boolean(updated.showWinners),
        nominationsOpen: Boolean(updated.nominationsOpen),
      },
    });
  } catch (err) {
    console.error("PATCH /api/admin/settings error:", err);
    return NextResponse.json(
      { error: "Không thể lưu cài đặt giải thưởng." },
      { status: 500 }
    );
  }
}
