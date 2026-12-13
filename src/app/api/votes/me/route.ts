import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { votes } from "@/db/schema";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: "Bạn cần đăng nhập để xem phiếu bình chọn." },
        { status: 401 }
      );
    }

    await ensureSchema();
    const rows = await db
      .select()
      .from(votes)
      .where(eq(votes.userId, session.user.id));

    return NextResponse.json({ votes: rows });
  } catch (err) {
    console.error("GET /api/votes/me error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách phiếu bình chọn." },
      { status: 500 }
    );
  }
}
