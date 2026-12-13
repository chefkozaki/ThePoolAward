import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { auth } from "@/auth";
import { CeremonyStageClient } from "@/components/ceremony/CeremonyStageClient";
import { computeCategoryStatistics, getEventSettings } from "@/lib/awards";

export const dynamic = "force-dynamic";

export default async function CeremonyPage() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login?callbackUrl=/ceremony");
  }

  if (session.user.role !== "ADMIN") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0e11] px-4">
        <div className="surface-panel max-w-md border-rose-500/30 p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-400" strokeWidth={1.75} />
          <h1 className="font-display mt-4 text-xl font-bold text-[#f8fafc]">
            Chỉ Admin mới có thể mở Chế độ Trình chiếu
          </h1>
          <p className="mt-2 text-sm text-[#a1adb8]">
            Tài khoản{" "}
            <span className="font-medium text-[#f8fafc]">
              @{session.user.discordUsername}
            </span>{" "}
            không có quyền điều khiển sân khấu công bố giải.
          </p>
          <Link href="/" className="btn-primary mt-6 min-h-[44px] px-5 py-2.5">
            Quay về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const [settings, allStats] = await Promise.all([
    getEventSettings(),
    computeCategoryStatistics(),
  ]);

  const ceremonyCategories = allStats.filter(
    (c) => c.status === "PUBLISHED" || c.status === "CLOSED"
  );

  return (
    <CeremonyStageClient
      eventTitle={settings.title}
      eventYear={settings.year}
      initialCategories={ceremonyCategories}
    />
  );
}
