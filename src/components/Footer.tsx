import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-white/[0.09] bg-[#0b0e11] py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" />
          <div>
            <p className="text-sm font-semibold tracking-tight text-[#f8fafc]">
              The Pool Award
            </p>
            <p className="text-xs text-[#6e7b88]">
              Giải thưởng tổng kết cuối năm · Cộng đồng INTERPOOL
            </p>
          </div>
        </div>

        <nav
          className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#a1adb8]"
          aria-label="Liên kết chân trang"
        >
          <Link
            href="/"
            className="rounded-[4px] transition-colors duration-150 hover:text-[#38bdf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
          >
            Trang chủ
          </Link>
          <Link
            href="/vote"
            className="rounded-[4px] transition-colors duration-150 hover:text-[#38bdf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
          >
            Hạng mục bình chọn
          </Link>
          <Link
            href="/my-votes"
            className="rounded-[4px] transition-colors duration-150 hover:text-[#38bdf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
          >
            Phiếu của tôi
          </Link>
          <Link
            href="/login"
            className="rounded-[4px] transition-colors duration-150 hover:text-[#38bdf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
          >
            Đăng nhập Discord
          </Link>
        </nav>
      </div>
    </footer>
  );
}
