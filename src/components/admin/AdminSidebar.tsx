"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  ArrowLeft,
  BarChart3,
  FolderKanban,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorPlay,
  Settings,
  Users,
  X,
} from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { cn } from "@/lib/utils";

interface AdminSidebarProps {
  adminName: string;
  adminUsername: string;
}

const navLinks = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, exact: true },
  {
    href: "/admin/categories",
    label: "Quản lý Hạng mục",
    icon: FolderKanban,
    exact: false,
  },
  {
    href: "/admin/nominees",
    label: "Quản lý Đề cử",
    icon: Users,
    exact: false,
  },
  {
    href: "/admin/nominations",
    label: "Duyệt Đề cử",
    icon: Inbox,
    exact: false,
  },
  {
    href: "/admin/statistics",
    label: "Thống kê Bình chọn",
    icon: BarChart3,
    exact: false,
  },
  {
    href: "/ceremony",
    label: "Trình chiếu Công bố",
    icon: MonitorPlay,
    exact: false,
  },
  {
    href: "/admin/settings",
    label: "Cài đặt Giải thưởng",
    icon: Settings,
    exact: false,
  },
];

export function AdminSidebar({
  adminName,
  adminUsername,
}: AdminSidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        {/* Brand */}
        <Link
          href="/admin"
          className="flex items-center gap-3 rounded-[4px] px-2 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
        >
          <BrandLogo size="sm" />
          <div>
            <p className="text-sm font-semibold tracking-tight text-[#f8fafc]">
              The Pool Award
            </p>
            <p className="text-[11px] font-medium text-[#6e7b88]">
              Admin Panel
            </p>
          </div>
        </Link>

        {/* Nav */}
        <nav className="space-y-1" aria-label="Điều hướng quản trị">
          {navLinks.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex min-h-[40px] items-center gap-2.5 rounded-[4px] border-l-2 px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]",
                  active
                    ? "border-[#38bdf8] bg-white/[0.06] text-[#f8fafc]"
                    : "border-transparent text-[#a1adb8] hover:bg-white/[0.04] hover:text-[#f8fafc]"
                )}
              >
                <Icon
                  className={cn("h-4 w-4 shrink-0", active && "text-[#38bdf8]")}
                  strokeWidth={1.75}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer / Back to Public */}
      <div className="space-y-2.5 border-t border-white/[0.09] pt-4">
        <div className="rounded-[6px] border border-white/[0.09] bg-[#11161b] px-3 py-2.5">
          <p className="truncate text-xs font-semibold text-[#f8fafc]">
            {adminName}
          </p>
          <p className="truncate text-[11px] text-[#a1adb8]">
            @{adminUsername}
          </p>
        </div>

        <Link
          href="/vote"
          className="btn-secondary min-h-[40px] w-full justify-start px-3 py-2 text-xs"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          Về trang bình chọn
        </Link>

        <button
          type="button"
          onClick={() => signOut({ callbackUrl: "/" })}
          className="btn-ghost min-h-[40px] w-full justify-start px-3 py-2 text-xs"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.75} />
          Đăng xuất
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 border-r border-white/[0.09] bg-[#0e1217] lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">
          {sidebarContent}
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/[0.09] bg-[#0e1217]/95 px-4 backdrop-blur-md lg:hidden">
        <Link
          href="/admin"
          className="flex items-center gap-2 rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
        >
          <BrandLogo size="sm" />
          <span className="text-sm font-semibold tracking-tight text-[#f8fafc]">
            Pool Award Admin
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          aria-label={mobileOpen ? "Đóng menu quản trị" : "Mở menu quản trị"}
          aria-expanded={mobileOpen}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-white/[0.09] bg-[#11161b] text-[#a1adb8] hover:text-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] active:scale-[0.97]"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" strokeWidth={1.75} />
          ) : (
            <Menu className="h-5 w-5" strokeWidth={1.75} />
          )}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-60 border-r border-white/[0.09] bg-[#0e1217]">
            {sidebarContent}
          </div>
          <div
            className="flex-1 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}
    </>
  );
}
