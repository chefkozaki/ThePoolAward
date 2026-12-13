import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldAlert } from "lucide-react";
import { auth } from "@/auth";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login?callbackUrl=/admin");
  }

  if (session.user.role !== "ADMIN") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0b0e11] px-4">
        <div className="surface-panel max-w-md border-rose-500/30 p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-rose-400" strokeWidth={1.75} />
          <h1 className="font-display mt-4 text-xl font-bold text-[#f8fafc]">
            Không có quyền truy cập Admin
          </h1>
          <p className="mt-2 text-sm text-[#a1adb8]">
            Tài khoản Discord{" "}
            <span className="font-medium text-[#f8fafc]">
              @{session.user.discordUsername}
            </span>{" "}
            không nằm trong danh sách quản trị viên của The Pool Award.
          </p>
          <Link href="/" className="btn-primary mt-6 min-h-[44px] px-5 py-2.5">
            Quay về trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#0b0e11] lg:flex-row">
      <AdminSidebar
        adminName={session.user.discordDisplayName}
        adminUsername={session.user.discordUsername}
      />
      <main className="flex-1 overflow-x-hidden p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
