import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  CheckSquare,
  Crown,
  ShieldCheck,
  Sparkles,
  Users,
  Vote,
} from "lucide-react";
import { auth } from "@/auth";
import { BrandLogo } from "@/components/BrandLogo";
import { CountdownTimer } from "@/components/CountdownTimer";
import { Footer } from "@/components/Footer";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { Navbar } from "@/components/Navbar";
import {
  getEventSettings,
  getPublicCategoriesWithNominees,
  getVotingWindowStatus,
} from "@/lib/awards";
import { formatDateTime } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [session, settings] = await Promise.all([auth(), getEventSettings()]);
  const showWinners = Boolean(settings.showWinners);
  const categories = await getPublicCategoriesWithNominees(
    session?.user?.id,
    showWinners
  );
  const votingStatus = getVotingWindowStatus(settings);

  const countdownTarget =
    votingStatus === "UPCOMING"
      ? settings.votingStartAt
      : settings.votingEndAt;

  const totalNominees = categories.reduce(
    (sum, cat) => sum + cat.nominees.length,
    0
  );

  const statusLabel =
    votingStatus === "OPEN"
      ? "Đang mở"
      : votingStatus === "UPCOMING"
        ? "Sắp mở"
        : "Đã đóng";

  const winnersList = showWinners
    ? categories
        .map((cat) => ({
          category: cat,
          winner: cat.nominees.find((n) => n.id === cat.winnerNomineeId),
        }))
        .filter((item) => Boolean(item.winner))
    : [];

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="flex-1">
        {/* TGA-Inspired Split Broadcast Stage Hero */}
        <section className="tga-hero-backdrop flex min-h-[calc(100dvh-4rem)] items-center border-b border-white/[0.09] py-14 sm:py-20">
          <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
              {/* Left Stage Showcase (7 cols) */}
              <div className="lg:col-span-7">
                <div className="relative flex min-h-[280px] flex-col justify-between gap-5 overflow-hidden rounded-[6px] border border-white/[0.12] bg-[#11161b] p-5 sm:min-h-[340px] sm:p-7">
                  {/* Architectural diagonal accent bars inspired by TGA trophy frame */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -left-8 top-0 h-full w-24 -skew-x-12 border-r border-[#38bdf8]/20 bg-gradient-to-b from-[#0ea5e9]/[0.08] via-transparent to-[#233242]/20"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-8 top-0 h-full w-24 -skew-x-12 border-l border-white/[0.06] bg-gradient-to-b from-[#1e2d3d]/25 via-transparent to-[#0ea5e9]/[0.06]"
                  />

                  {/* Stage Top Bar */}
                  <div className="relative z-10 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <BrandLogo size="sm" />
                      <div>
                        <p className="text-xs font-semibold text-[#f8fafc]">
                          {settings.title}
                        </p>
                        <p className="text-[11px] tabular-nums text-[#a1adb8]">
                          INTERPOOL · {settings.year}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center rounded-[4px] border px-2.5 py-1 text-xs font-semibold ${
                        votingStatus === "OPEN"
                          ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-300"
                          : votingStatus === "UPCOMING"
                            ? "border-[#38bdf8]/40 bg-[#0ea5e9]/10 text-[#38bdf8]"
                            : "border-white/[0.1] bg-[#182028] text-[#a1adb8]"
                      }`}
                    >
                      {statusLabel}
                    </span>
                  </div>

                  {/* Stage Center: Countdown */}
                  <div className="relative z-10 my-auto py-4 text-center">
                    <CountdownTimer
                      targetMs={countdownTarget}
                      status={votingStatus}
                    />
                  </div>

                  {/* Stage Lower-Third Telemetry Bar */}
                  <div className="relative z-10 grid grid-cols-3 rounded-[4px] border border-white/[0.09] bg-[#0b0e11]/85 px-3 py-2.5 text-center backdrop-blur-sm">
                    <div className="px-1.5">
                      <p className="font-display text-lg font-bold tabular-nums text-[#f8fafc] sm:text-xl">
                        {categories.length}
                      </p>
                      <p className="text-[11px] font-medium text-[#6e7b88]">
                        Hạng mục
                      </p>
                    </div>
                    <div className="border-x border-white/[0.09] px-1.5">
                      <p className="font-display text-lg font-bold tabular-nums text-[#38bdf8] sm:text-xl">
                        {totalNominees}
                      </p>
                      <p className="text-[11px] font-medium text-[#6e7b88]">
                        Đề cử
                      </p>
                    </div>
                    <div className="px-1.5">
                      <p className="text-xs font-semibold leading-7 text-[#f8fafc] sm:text-base">
                        Discord OAuth
                      </p>
                      <p className="text-[11px] font-medium text-[#6e7b88]">
                        Xác thực
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column Lockup (5 cols) */}
              <div className="lg:col-span-5">
                <div className="flex items-center gap-3.5">
                  <BrandLogo size="md" />
                  <div className="leading-tight">
                    <p className="text-xs font-semibold tracking-[0.12em] text-[#a1adb8]">
                      CỘNG ĐỒNG INTERPOOL
                    </p>
                    <p className="text-base font-bold tracking-tight text-[#f8fafc]">
                      {settings.title}
                    </p>
                  </div>
                </div>

                <h1 className="font-display mt-6 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
                  <span className="block text-[#38bdf8]">BÌNH CHỌN</span>
                  <span className="block text-[#f8fafc]">
                    POOL AWARD {settings.year}
                  </span>
                </h1>

                <p className="mt-4 text-sm font-medium text-[#f8fafc]/90 sm:text-base">
                  {settings.subtitle}
                </p>
                <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#a1adb8]">
                  {settings.heroDescription}
                </p>

                {/* Outlined Quick-Access Tile Row (TGA platform strip aesthetic) */}
                <div className="mt-6 flex items-center gap-2.5">
                  <Link
                    href="/vote"
                    className="flex h-12 w-20 flex-col items-center justify-center gap-1 rounded-[4px] border border-white/[0.14] bg-[#11161b]/70 text-[#f8fafc] transition-colors duration-150 hover:border-[#38bdf8] hover:text-[#38bdf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
                  >
                    <Vote className="h-4 w-4" strokeWidth={1.75} />
                    <span className="text-[10px] font-medium">Bình chọn</span>
                  </Link>
                  <Link
                    href="/nominate"
                    className="flex h-12 w-20 flex-col items-center justify-center gap-1 rounded-[4px] border border-white/[0.14] bg-[#11161b]/70 text-[#f8fafc] transition-colors duration-150 hover:border-[#38bdf8] hover:text-[#38bdf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
                  >
                    <Sparkles className="h-4 w-4" strokeWidth={1.75} />
                    <span className="text-[10px] font-medium">Đề cử</span>
                  </Link>
                  <Link
                    href="/my-votes"
                    className="flex h-12 w-20 flex-col items-center justify-center gap-1 rounded-[4px] border border-white/[0.14] bg-[#11161b]/70 text-[#f8fafc] transition-colors duration-150 hover:border-[#38bdf8] hover:text-[#38bdf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
                  >
                    <CheckSquare className="h-4 w-4" strokeWidth={1.75} />
                    <span className="text-[10px] font-medium">Phiếu bầu</span>
                  </Link>
                </div>

                {/* Primary + Secondary CTAs */}
                <div className="mt-7 flex flex-wrap items-center gap-3">
                  <Link
                    href="/vote"
                    className="btn-primary min-h-[44px] px-6 py-3 tracking-[0.04em]"
                  >
                    Bắt đầu bình chọn
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>

                  {Boolean(settings.nominationsOpen) ? (
                    <Link
                      href="/nominate"
                      className="btn-secondary min-h-[44px] px-5 py-3"
                    >
                      Gửi đề cử cộng đồng
                    </Link>
                  ) : session?.user ? (
                    <Link
                      href="/my-votes"
                      className="btn-secondary min-h-[44px] px-5 py-3"
                    >
                      Phiếu của tôi
                    </Link>
                  ) : (
                    <Link
                      href="/login"
                      className="btn-secondary min-h-[44px] px-5 py-3"
                    >
                      Đăng nhập Discord
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Winners Showcase if Enabled */}
        {showWinners && winnersList.length > 0 && (
          <section className="border-b border-white/[0.09] bg-[#0e1217] py-16">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <Crown className="h-5 w-5 text-[#38bdf8]" strokeWidth={1.75} />
                <div>
                  <p className="text-xs font-medium text-[#38bdf8]">
                    Vinh danh kết quả chính thức
                  </p>
                  <h2 className="font-display text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
                    Chủ nhân giải thưởng {settings.year}
                  </h2>
                </div>
              </div>

              <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {winnersList.map(({ category, winner }) => (
                  <Link
                    key={category.id}
                    href={`/vote/${category.slug}`}
                    className="group rounded-[6px] border border-[#38bdf8]/35 bg-[#11161b] p-4 transition-colors duration-150 hover:border-[#38bdf8]/70 hover:bg-[#182028] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
                  >
                    <p className="text-xs font-medium text-[#38bdf8]">
                      {category.name}
                    </p>
                    <div className="mt-3 flex items-center gap-3.5">
                      {winner?.imageUrl ? (
                        <img
                          src={winner.imageUrl}
                          alt={winner.name}
                          className="h-14 w-14 rounded-[4px] object-cover ring-1 ring-[#38bdf8]/40"
                        />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-[4px] border border-[#38bdf8]/30 bg-[#0ea5e9]/10 text-[#38bdf8]">
                          <Crown className="h-6 w-6" strokeWidth={1.75} />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="truncate text-base font-semibold text-[#f8fafc] group-hover:text-[#38bdf8]">
                          {winner?.name}
                        </h3>
                        {winner?.subtitle && (
                          <p className="truncate text-xs text-[#a1adb8]">
                            {winner.subtitle}
                          </p>
                        )}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Featured Categories */}
        <section className="py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-medium text-[#38bdf8]">
                  Các hạng mục tranh giải
                </p>
                <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
                  Hạng mục nổi bật
                </h2>
              </div>
              <Link
                href="/vote"
                className="inline-flex items-center gap-1.5 rounded-[4px] text-sm font-medium text-[#38bdf8] transition-colors duration-150 hover:text-[#7dd3fc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
              >
                Xem tất cả hạng mục
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </Link>
            </div>

            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {categories.slice(0, 6).map((cat) => (
                <Link
                  key={cat.id}
                  href={`/vote/${cat.slug}`}
                  className="group flex flex-col justify-between rounded-[6px] border border-white/[0.09] bg-[#11161b] p-5 transition-colors duration-150 hover:border-[#38bdf8]/50 hover:bg-[#182028] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-[4px] border border-white/[0.09] bg-[#182028] px-2.5 py-0.5 text-xs font-medium text-[#a1adb8]">
                        {cat.groupName}
                      </span>
                      {cat.votedNomineeId && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                          <CheckCircle2
                            className="h-3.5 w-3.5"
                            strokeWidth={1.75}
                          />
                          Đã chọn
                        </span>
                      )}
                    </div>
                    <h3 className="mt-4 text-base font-semibold text-[#f8fafc] transition-colors duration-150 group-hover:text-[#38bdf8]">
                      {cat.name}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#a1adb8]">
                      {cat.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.09] pt-3.5 text-xs font-medium">
                    <span className="inline-flex items-center gap-1.5 tabular-nums text-[#a1adb8]">
                      <Users
                        className="h-3.5 w-3.5 text-[#6e7b88]"
                        strokeWidth={1.75}
                      />
                      {cat.nominees.length} đề cử
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#38bdf8]">
                      Bình chọn
                      <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Rules & Fairness Section */}
        <section className="border-t border-white/[0.09] bg-[#0e1217] py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
              <div className="space-y-4">
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38bdf8]">
                  <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                  Thể lệ và minh bạch
                </p>
                <h2 className="font-display text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
                  Bình chọn công bằng cho đại gia đình INTERPOOL
                </h2>
                <p className="max-w-prose text-sm leading-relaxed text-[#a1adb8]">
                  Mỗi lá phiếu là một sự ghi nhận dành cho những đóng góp của
                  thành viên trong suốt năm {settings.year}. Hệ thống sử dụng
                  xác thực Discord OAuth và đối chiếu tự động Discord Username
                  để đảm bảo tính khách quan tuyệt đối.
                </p>
                <div className="grid gap-3 pt-2 sm:grid-cols-2">
                  <div className="rounded-[6px] border border-white/[0.09] bg-[#11161b] p-4">
                    <Award
                      className="h-4 w-4 text-[#38bdf8]"
                      strokeWidth={1.75}
                    />
                    <h3 className="mt-2.5 text-sm font-semibold text-[#f8fafc]">
                      1 phiếu / hạng mục
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#a1adb8]">
                      Mỗi tài khoản Discord chỉ được tính 1 phiếu hợp lệ cho
                      từng hạng mục.
                    </p>
                  </div>
                  <div className="rounded-[6px] border border-white/[0.09] bg-[#11161b] p-4">
                    <ShieldCheck
                      className="h-4 w-4 text-[#38bdf8]"
                      strokeWidth={1.75}
                    />
                    <h3 className="mt-2.5 text-sm font-semibold text-[#f8fafc]">
                      Chống tự bình chọn
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#a1adb8]">
                      Người được đề cử sẽ bị khóa nút bình chọn cho chính mình
                      qua Discord Username.
                    </p>
                  </div>
                </div>
              </div>

              <div className="surface-panel p-6">
                <h3 className="text-sm font-semibold text-[#f8fafc]">
                  Thông tin cổng bình chọn
                </h3>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-4 border-b border-white/[0.09] pb-3">
                    <dt className="text-[#a1adb8]">Thời gian mở cổng</dt>
                    <dd className="text-xs font-medium tabular-nums text-[#f8fafc] sm:text-sm">
                      {formatDateTime(settings.votingStartAt)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-b border-white/[0.09] pb-3">
                    <dt className="text-[#a1adb8]">Thời gian đóng cổng</dt>
                    <dd className="text-xs font-medium tabular-nums text-[#f8fafc] sm:text-sm">
                      {formatDateTime(settings.votingEndAt)}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-b border-white/[0.09] pb-3">
                    <dt className="text-[#a1adb8]">Thay đổi phiếu bầu</dt>
                    <dd className="text-xs font-medium text-[#38bdf8] sm:text-sm">
                      {settings.allowVoteChange
                        ? "Cho phép trước khi đóng cổng"
                        : "Không cho phép đổi"}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4 rounded-[4px] border border-white/[0.09] bg-[#0b0e11] p-4">
                  <MarkdownRenderer content={settings.rulesMarkdown} />
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
