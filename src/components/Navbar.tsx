"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import {
  LogOut,
  Menu,
  Shield,
  User,
  X,
} from "lucide-react";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";
import { cn } from "@/lib/utils";

export function Navbar() {
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: "/", label: "Trang chủ" },
    { href: "/nominate", label: "Đề cử" },
    { href: "/vote", label: "Bình chọn" },
    { href: "/my-votes", label: "Phiếu của tôi" },
  ];

  if (session?.user?.role === "ADMIN") {
    navItems.push({
      href: "/admin",
      label: "Admin Panel",
    });
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.09] bg-[#0b0e11]/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Left: Brand Logo + Desktop Nav */}
        <div className="flex items-center gap-6 lg:gap-8">
          <Link
            href="/"
            className="flex items-center gap-2.5 rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
            aria-label="The Pool Award — Trang chủ"
          >
            <BrandLogo size="sm" />
            <span className="hidden text-sm font-bold tracking-tight text-[#f8fafc] sm:inline">
              The Pool Award
            </span>
          </Link>

          <nav
            className="hidden items-center gap-5 md:flex"
            aria-label="Điều hướng chính"
          >
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "relative inline-flex h-16 items-center px-1 text-xs font-semibold tracking-[0.06em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]",
                    active
                      ? "border-b-2 border-[#38bdf8] text-[#f8fafc]"
                      : "border-b-2 border-transparent text-[#a1adb8] hover:text-[#f8fafc]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Auth Controls */}
        <div className="hidden items-center gap-3 md:flex">
          {status === "loading" ? (
            <div className="h-9 w-28 animate-pulse rounded-[4px] bg-[#11161b]" />
          ) : session?.user ? (
            <div className="flex items-center gap-2.5 rounded-[6px] border border-white/[0.09] bg-[#11161b] py-1 pl-1.5 pr-2">
              {session.user.avatarUrl ? (
                <img
                  src={session.user.avatarUrl}
                  alt={session.user.discordDisplayName}
                  className="h-7 w-7 rounded-[4px] object-cover ring-1 ring-white/[0.12]"
                />
              ) : (
                <div className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#182028] text-xs font-semibold text-[#f8fafc] ring-1 ring-white/[0.12]">
                  {session.user.discordUsername.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="flex flex-col leading-tight">
                <span className="flex items-center gap-1 text-xs font-semibold text-[#f8fafc]">
                  {session.user.discordDisplayName}
                  {session.user.role === "ADMIN" && (
                    <Shield
                      className="h-3 w-3 text-[#38bdf8]"
                      strokeWidth={1.75}
                    />
                  )}
                </span>
                <span className="text-[11px] tabular-nums text-[#a1adb8]">
                  @{session.user.discordUsername}
                </span>
              </div>
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                title="Đăng xuất"
                aria-label="Đăng xuất"
                className="ml-1 inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-[#a1adb8] transition-colors duration-150 hover:bg-white/[0.08] hover:text-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] active:scale-[0.97]"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-[4px] px-3 py-1.5 text-xs font-semibold tracking-[0.06em] text-[#f8fafc] transition-colors duration-150 hover:bg-white/[0.06] hover:text-[#38bdf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
            >
              Đăng nhập
              <User className="h-4 w-4 text-[#a1adb8]" strokeWidth={1.75} />
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[4px] border border-white/[0.09] bg-[#11161b] text-[#a1adb8] transition-colors duration-150 hover:border-white/[0.2] hover:text-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] active:scale-[0.97] md:hidden"
          aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
          aria-expanded={mobileOpen}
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
        <div className="border-t border-white/[0.09] bg-[#0e1217] px-4 py-4 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Điều hướng di động">
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex min-h-[44px] items-center rounded-[4px] border-l-2 px-3.5 py-2.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]",
                    active
                      ? "border-[#38bdf8] bg-white/[0.06] text-[#f8fafc]"
                      : "border-transparent text-[#a1adb8] hover:bg-white/[0.04] hover:text-[#f8fafc]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 border-t border-white/[0.09] pt-4">
            {session?.user ? (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-white/[0.1] bg-[#182028] text-xs font-semibold text-[#f8fafc]">
                    {session.user.discordUsername.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-[#f8fafc]">
                      {session.user.discordDisplayName}
                    </p>
                    <p className="text-xs text-[#a1adb8]">
                      @{session.user.discordUsername}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="btn-secondary min-h-[44px]"
                >
                  <LogOut className="h-4 w-4" strokeWidth={1.75} />
                  Đăng xuất
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="btn-primary min-h-[44px] w-full"
              >
                <User className="h-4 w-4" strokeWidth={1.75} />
                Đăng nhập Discord
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
