import { NextResponse } from "next/server";
import { auth } from "@/auth";
import {
  getEventSettings,
  getPublicCategoriesWithNominees,
} from "@/lib/awards";

export async function GET() {
  try {
    const [session, settings] = await Promise.all([
      auth(),
      getEventSettings(),
    ]);
    const categories = await getPublicCategoriesWithNominees(
      session?.user?.id,
      Boolean(settings.showWinners)
    );
    return NextResponse.json({ categories });
  } catch (err) {
    console.error("GET /api/categories error:", err);
    return NextResponse.json(
      { error: "Không thể tải danh sách hạng mục." },
      { status: 500 }
    );
  }
}
