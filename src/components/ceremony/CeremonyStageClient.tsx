"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Crown,
  Eye,
  EyeOff,
  Loader2,
  Maximize2,
  Minimize2,
  PartyPopper,
  SkipForward,
  X,
} from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import type { CategoryStatistic } from "@/lib/awards";
import { OceanFireworksCanvas } from "./OceanFireworksCanvas";

type StagePhase = "INTRO" | "NOMINEES" | "COUNTDOWN" | "REVEAL" | "FINALE";

interface CeremonyStageClientProps {
  eventTitle: string;
  eventYear: number;
  initialCategories: CategoryStatistic[];
}

export function CeremonyStageClient({
  eventTitle,
  eventYear,
  initialCategories,
}: CeremonyStageClientProps) {
  const [categories, setCategories] =
    useState<CategoryStatistic[]>(initialCategories);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState<StagePhase>("INTRO");
  const [countdownNum, setCountdownNum] = useState(3);
  const [burstTrigger, setBurstTrigger] = useState(0);
  const [showNumbers, setShowNumbers] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [savingWinner, setSavingWinner] = useState(false);

  const currentCategory = categories[currentIndex];

  // Determine winner to display: explicit winnerNomineeId if set, else top #1 by voteCount
  const revealedWinner = currentCategory
    ? (currentCategory.nominees.find((n) => n.isWinner) ??
      currentCategory.nominees[0] ??
      null)
    : null;

  const triggerReveal = useCallback(() => {
    setPhase("REVEAL");
    setBurstTrigger((c) => c + 1);
  }, []);

  // Handle 3 -> 2 -> 1 countdown
  useEffect(() => {
    if (phase !== "COUNTDOWN") return;
    if (countdownNum <= 0) {
      triggerReveal();
      return;
    }
    const timer = setTimeout(() => {
      setCountdownNum((n) => n - 1);
    }, 800);
    return () => clearTimeout(timer);
  }, [phase, countdownNum, triggerReveal]);

  const startCountdown = useCallback(() => {
    setCountdownNum(3);
    setPhase("COUNTDOWN");
  }, []);

  const goToCategory = useCallback(
    (idx: number) => {
      if (idx < 0 || idx >= categories.length) return;
      setCurrentIndex(idx);
      setPhase("INTRO");
    },
    [categories.length]
  );

  const advanceStage = useCallback(() => {
    if (!currentCategory) return;
    if (phase === "INTRO") {
      setPhase("NOMINEES");
    } else if (phase === "NOMINEES") {
      startCountdown();
    } else if (phase === "COUNTDOWN") {
      triggerReveal();
    } else if (phase === "REVEAL") {
      if (currentIndex < categories.length - 1) {
        goToCategory(currentIndex + 1);
      } else {
        setPhase("FINALE");
        setBurstTrigger((c) => c + 1);
      }
    }
  }, [
    categories.length,
    currentCategory,
    currentIndex,
    goToCategory,
    phase,
    startCountdown,
    triggerReveal,
  ]);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      // Ignore fullscreen denial in restricted browsers
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  // Keyboard shortcuts for smooth Discord Voice/Stage hosting
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.tagName === "TEXTAREA")
      ) {
        return;
      }

      if (e.code === "Space" || e.code === "Enter") {
        e.preventDefault();
        advanceStage();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        goToCategory(currentIndex + 1);
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        goToCategory(currentIndex - 1);
      } else if (e.key.toLowerCase() === "f") {
        e.preventDefault();
        toggleFullscreen();
      } else if (e.key.toLowerCase() === "r") {
        e.preventDefault();
        setBurstTrigger((c) => c + 1);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [advanceStage, currentIndex, goToCategory, toggleFullscreen]);

  async function handleSaveOfficialWinner() {
    if (!currentCategory || !revealedWinner) return;
    setSavingWinner(true);
    try {
      const res = await fetch(
        `/api/admin/categories/${currentCategory.categoryId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            winnerNomineeId: revealedWinner.nomineeId,
          }),
        }
      );
      if (res.ok) {
        setCategories((prev) =>
          prev.map((cat) =>
            cat.categoryId === currentCategory.categoryId
              ? {
                  ...cat,
                  winnerNomineeId: revealedWinner.nomineeId,
                  nominees: cat.nominees.map((n) => ({
                    ...n,
                    isWinner: n.nomineeId === revealedWinner.nomineeId,
                  })),
                }
              : cat
          )
        );
      }
    } finally {
      setSavingWinner(false);
    }
  }

  if (categories.length === 0) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#0b0e11] p-6 text-center">
        <BrandLogo size="md" />
        <h1 className="font-display mt-4 text-2xl font-bold text-[#f8fafc]">
          Chưa có hạng mục nào để trình chiếu
        </h1>
        <Link href="/admin/categories" className="btn-primary mt-6 min-h-[44px]">
          Quay về Quản lý Hạng mục
        </Link>
      </div>
    );
  }

  return (
    <div className="tga-hero-backdrop relative flex min-h-screen flex-col overflow-hidden bg-[#0b0e11] text-[#f8fafc]">
      {/* Architectural diagonal stage accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-16 top-0 h-full w-40 -skew-x-12 border-r border-[#38bdf8]/20 bg-gradient-to-b from-[#0ea5e9]/[0.08] via-transparent to-[#233242]/20"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -right-16 top-0 h-full w-40 -skew-x-12 border-l border-white/[0.06] bg-gradient-to-b from-[#1e2d3d]/25 via-transparent to-[#0ea5e9]/[0.06]"
      />

      <OceanFireworksCanvas burstTrigger={burstTrigger} />

      {/* Top Host HUD */}
      <header className="relative z-40 flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.09] bg-[#0b0e11]/95 px-4 py-3 backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-3">
          <BrandLogo size="sm" />
          <div>
            <p className="text-xs font-semibold tracking-tight text-[#f8fafc] sm:text-sm">
              {eventTitle} · {eventYear}
            </p>
            <p className="text-[11px] font-medium text-[#38bdf8]">
              Sân khấu công bố trực tiếp
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="ceremony-category-select" className="sr-only">
            Chọn hạng mục trình chiếu
          </label>
          <select
            id="ceremony-category-select"
            value={currentIndex}
            onChange={(e) => goToCategory(Number(e.target.value))}
            className="input-field max-w-[230px] py-1.5 text-xs font-medium"
          >
            {categories.map((cat, idx) => (
              <option key={cat.categoryId} value={idx}>
                {String(idx + 1).padStart(2, "0")}. {cat.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowNumbers((v) => !v)}
            title="Ẩn/hiện số phiếu & %"
            aria-label={showNumbers ? "Ẩn số phiếu" : "Hiện số phiếu"}
            className="btn-secondary min-h-[36px] px-3 py-1.5 text-xs"
          >
            {showNumbers ? (
              <Eye className="h-3.5 w-3.5 text-[#38bdf8]" strokeWidth={1.75} />
            ) : (
              <EyeOff className="h-3.5 w-3.5 text-[#a1adb8]" strokeWidth={1.75} />
            )}
            <span className="hidden sm:inline">
              {showNumbers ? "Hiện số phiếu" : "Ẩn số phiếu"}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toàn màn hình (F)"
            aria-label={isFullscreen ? "Thoát toàn màn hình" : "Toàn màn hình"}
            className="btn-secondary min-h-[36px] px-2.5 py-1.5 text-xs"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5 text-[#38bdf8]" strokeWidth={1.75} />
            ) : (
              <Maximize2 className="h-3.5 w-3.5 text-[#38bdf8]" strokeWidth={1.75} />
            )}
          </button>

          <Link
            href="/admin/statistics"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-[4px] border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-200 transition-colors duration-150 hover:bg-rose-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 active:scale-[0.97]"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
            Thoát
          </Link>
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative z-20 flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-8">
        {phase === "FINALE" ? (
          <div className="mx-auto max-w-4xl space-y-6 text-center">
            <div className="flex justify-center">
              <BrandLogo size="lg" />
            </div>
            <p className="text-xs font-semibold text-[#38bdf8]">
              INTERPOOL · {eventYear}
            </p>
            <h1 className="font-display text-4xl font-bold tracking-tight text-[#f8fafc] sm:text-5xl">
              Cảm ơn cộng đồng INTERPOOL
            </h1>
            <p className="mx-auto max-w-prose text-sm leading-relaxed text-[#a1adb8] sm:text-base">
              Lễ công bố giải thưởng {eventTitle} {eventYear} đã khép lại. Chúc
              mừng tất cả các gương mặt được vinh danh và hẹn gặp lại ở mùa giải
              tiếp theo.
            </p>

            <div className="mt-8 grid gap-3 text-left sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((cat) => {
                const win =
                  cat.nominees.find((n) => n.isWinner) ?? cat.nominees[0];
                return (
                  <div
                    key={cat.categoryId}
                    className="rounded-[6px] border border-white/[0.09] bg-[#11161b]/95 p-4"
                  >
                    <p className="text-xs font-medium text-[#38bdf8]">
                      {cat.name}
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-base font-semibold text-[#f8fafc]">
                      <Crown className="h-4 w-4 shrink-0 text-[#38bdf8]" strokeWidth={1.75} />
                      <span className="truncate">
                        {win ? win.name : "Chưa có đề cử"}
                      </span>
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap justify-center gap-3 pt-4">
              <button
                type="button"
                onClick={() => setBurstTrigger((c) => c + 1)}
                className="btn-secondary min-h-[44px] px-5"
              >
                <PartyPopper className="h-4 w-4 text-[#38bdf8]" strokeWidth={1.75} />
                Bắn pháo hoa lại (R)
              </button>
              <button
                type="button"
                onClick={() => goToCategory(0)}
                className="btn-primary min-h-[44px] px-6"
              >
                Trình chiếu lại từ đầu
              </button>
            </div>
          </div>
        ) : phase === "INTRO" && currentCategory ? (
          <div className="mx-auto max-w-4xl space-y-6 text-center">
            <div className="inline-flex items-center gap-2 rounded-[4px] border border-[#38bdf8]/35 bg-[#0ea5e9]/10 px-3.5 py-1.5 text-xs font-semibold tabular-nums text-[#38bdf8]">
              Hạng mục {String(currentIndex + 1).padStart(2, "0")} /{" "}
              {String(categories.length).padStart(2, "0")} ·{" "}
              {currentCategory.groupName}
            </div>

            <h1 className="font-display text-4xl font-bold tracking-tight text-[#f8fafc] sm:text-6xl">
              {currentCategory.name}
            </h1>

            <p className="mx-auto max-w-prose text-sm tabular-nums text-[#a1adb8] sm:text-lg">
              {currentCategory.nomineeCount} đề cử tranh giải ·{" "}
              {currentCategory.totalVotes} phiếu bầu hợp lệ
            </p>

            <div className="pt-4">
              <button
                type="button"
                onClick={() => setPhase("NOMINEES")}
                className="btn-primary min-h-[48px] px-7 py-3.5 text-base"
              >
                Hiển thị các đề cử
                <ArrowRight className="h-5 w-5" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        ) : phase === "NOMINEES" && currentCategory ? (
          <div className="mx-auto w-full max-w-6xl space-y-8">
            <div className="text-center">
              <p className="text-xs font-medium tabular-nums text-[#38bdf8]">
                Hạng mục {String(currentIndex + 1).padStart(2, "0")} · Các đề cử
                chính thức
              </p>
              <h2 className="font-display mt-1.5 text-3xl font-bold tracking-tight text-[#f8fafc] sm:text-4xl">
                {currentCategory.name}
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {currentCategory.nominees.map((nom) => (
                <div
                  key={nom.nomineeId}
                  className="overflow-hidden rounded-[6px] border border-white/[0.09] bg-[#11161b]/95"
                >
                  <div className="aspect-[4/3] w-full border-b border-white/[0.09] bg-[#0b0e11]">
                    {nom.imageUrl ? (
                      <img
                        src={nom.imageUrl}
                        alt={nom.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-[#182028] font-display text-2xl font-bold text-[#6e7b88]">
                        {nom.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <h3 className="text-base font-semibold text-[#f8fafc]">
                      {nom.name}
                    </h3>
                    {nom.subtitle && (
                      <p className="mt-0.5 text-xs font-medium text-[#38bdf8]">
                        {nom.subtitle}
                      </p>
                    )}
                    {nom.discordUsername && (
                      <p className="mt-1.5 text-[11px] text-[#a1adb8]">
                        @{nom.discordUsername}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={startCountdown}
                className="btn-primary min-h-[48px] px-8 py-3.5 text-base"
              >
                <Crown className="h-5 w-5" strokeWidth={1.75} />
                Mở kết quả (3-2-1)
              </button>
            </div>
          </div>
        ) : phase === "COUNTDOWN" && currentCategory ? (
          <div className="flex flex-col items-center justify-center space-y-6 text-center">
            <p className="text-sm font-medium text-[#38bdf8]">
              {currentCategory.name}
            </p>
            <div className="flex h-44 w-44 items-center justify-center rounded-full border-2 border-[#38bdf8]/70 bg-[#11161b]">
              <span className="font-display text-8xl font-bold tabular-nums text-[#f8fafc]">
                {Math.max(1, countdownNum)}
              </span>
            </div>
            <button
              type="button"
              onClick={triggerReveal}
              className="btn-secondary min-h-[40px] text-xs"
            >
              <SkipForward className="h-3.5 w-3.5" strokeWidth={1.75} />
              Mở kết quả ngay
            </button>
          </div>
        ) : phase === "REVEAL" && currentCategory ? (
          <div className="mx-auto w-full max-w-6xl space-y-8">
            <div className="text-center">
              <p className="text-xs font-semibold tracking-[0.14em] text-[#38bdf8]">
                CHỦ NHÂN GIẢI THƯỞNG
              </p>
              <h2 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
                {currentCategory.name}
              </h2>
            </div>

            {revealedWinner ? (
              <div className="grid gap-6 lg:grid-cols-5 lg:items-center">
                {/* Winner Hero Card */}
                <div className="lg:col-span-3">
                  <div className="relative overflow-hidden rounded-[8px] border border-[#38bdf8]/60 bg-[#11161b] p-6 sm:p-8">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -left-8 top-0 h-full w-20 -skew-x-12 border-r border-[#38bdf8]/20 bg-[#0ea5e9]/[0.06]"
                    />
                    <div className="relative z-10 flex flex-col items-center gap-6 sm:flex-row">
                      <div className="relative h-40 w-40 shrink-0 overflow-hidden rounded-[6px] border border-[#38bdf8]/50 bg-[#0b0e11] sm:h-48 sm:w-48">
                        {revealedWinner.imageUrl ? (
                          <img
                            src={revealedWinner.imageUrl}
                            alt={revealedWinner.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center bg-[#182028] text-4xl font-bold text-[#38bdf8]">
                            <Crown className="h-14 w-14" strokeWidth={1.75} />
                          </div>
                        )}
                      </div>

                      <div className="text-center sm:text-left">
                        <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0ea5e9] px-3 py-1 text-xs font-bold text-[#0b0e11]">
                          <Crown className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Quán quân
                        </span>
                        <h3 className="font-display mt-3 text-3xl font-bold tracking-tight text-[#f8fafc] sm:text-4xl">
                          {revealedWinner.name}
                        </h3>
                        {revealedWinner.subtitle && (
                          <p className="mt-1 text-sm font-medium text-[#38bdf8]">
                            {revealedWinner.subtitle}
                          </p>
                        )}
                        {revealedWinner.discordUsername && (
                          <p className="mt-1 text-xs text-[#a1adb8]">
                            @{revealedWinner.discordUsername}
                          </p>
                        )}

                        {showNumbers && (
                          <div className="mt-5 inline-flex items-center gap-3 rounded-[6px] border border-white/[0.1] bg-[#0b0e11] px-4 py-2.5">
                            <span className="font-display text-2xl font-bold tabular-nums text-[#38bdf8]">
                              {revealedWinner.percentage}%
                            </span>
                            <span className="text-xs font-medium tabular-nums text-[#a1adb8]">
                              ({revealedWinner.voteCount} /{" "}
                              {currentCategory.totalVotes} phiếu)
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Live Ranking Bars */}
                <div className="surface-panel space-y-3 p-5 lg:col-span-2">
                  <p className="text-xs font-semibold text-[#38bdf8]">
                    Kết quả xếp hạng
                  </p>
                  <div className="space-y-3">
                    {currentCategory.nominees.map((nom) => (
                      <div key={nom.nomineeId} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs font-medium">
                          <span className="truncate text-[#f8fafc]">
                            <span className="tabular-nums text-[#6e7b88]">
                              #{nom.rank}
                            </span>{" "}
                            {nom.name}
                          </span>
                          {showNumbers && (
                            <span className="shrink-0 tabular-nums text-[#38bdf8]">
                              {nom.voteCount} ({nom.percentage}%)
                            </span>
                          )}
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#182028]">
                          <div
                            className={`h-full rounded-full transition-[width] duration-500 ease-out ${
                              nom.rank === 1
                                ? "bg-[#0ea5e9]"
                                : "bg-[#38bdf8]/40"
                            }`}
                            style={{
                              width: showNumbers
                                ? `${Math.max(4, nom.percentage)}%`
                                : "0%",
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-center text-[#a1adb8]">
                Hạng mục này chưa có đề cử.
              </p>
            )}

            {/* Host Controls */}
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              {revealedWinner && (
                <button
                  type="button"
                  disabled={
                    savingWinner ||
                    currentCategory.winnerNomineeId === revealedWinner.nomineeId
                  }
                  onClick={handleSaveOfficialWinner}
                  className="btn-secondary min-h-[44px] border-[#38bdf8]/40 text-xs"
                >
                  {savingWinner ? (
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-[#38bdf8]" strokeWidth={1.75} />
                  )}
                  {currentCategory.winnerNomineeId === revealedWinner.nomineeId
                    ? "Đã lưu Quán quân chính thức"
                    : "Lưu Quán quân chính thức"}
                </button>
              )}

              <button
                type="button"
                onClick={() => setBurstTrigger((c) => c + 1)}
                className="btn-secondary min-h-[44px] text-xs"
              >
                <PartyPopper className="h-4 w-4 text-[#38bdf8]" strokeWidth={1.75} />
                Pháo hoa (R)
              </button>

              <button
                type="button"
                onClick={advanceStage}
                className="btn-primary min-h-[44px] px-6"
              >
                {currentIndex < categories.length - 1
                  ? "Hạng mục tiếp theo"
                  : "Màn kết thúc lễ trao giải"}
                <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        ) : null}
      </main>

      {/* Bottom Host Shortcut Bar */}
      <footer className="relative z-40 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.09] bg-[#0b0e11]/95 px-4 py-2.5 text-[11px] text-[#a1adb8] backdrop-blur-md sm:px-8">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => goToCategory(currentIndex - 1)}
            className="btn-secondary min-h-[32px] px-2.5 py-1 text-xs"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
            Trước
          </button>
          <button
            type="button"
            disabled={currentIndex >= categories.length - 1}
            onClick={() => goToCategory(currentIndex + 1)}
            className="btn-secondary min-h-[32px] px-2.5 py-1 text-xs"
          >
            Sau
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>

        <div className="hidden items-center gap-4 sm:flex">
          <span>
            <kbd className="rounded-[4px] border border-white/[0.1] bg-[#11161b] px-1.5 py-0.5 text-[#f8fafc]">
              Space
            </kbd>{" "}
            Bước tiếp
          </span>
          <span>
            <kbd className="rounded-[4px] border border-white/[0.1] bg-[#11161b] px-1.5 py-0.5 text-[#f8fafc]">
              ← / →
            </kbd>{" "}
            Chuyển hạng mục
          </span>
          <span>
            <kbd className="rounded-[4px] border border-white/[0.1] bg-[#11161b] px-1.5 py-0.5 text-[#f8fafc]">
              F
            </kbd>{" "}
            Toàn màn hình
          </span>
          <span>
            <kbd className="rounded-[4px] border border-white/[0.1] bg-[#11161b] px-1.5 py-0.5 text-[#f8fafc]">
              R
            </kbd>{" "}
            Pháo hoa
          </span>
        </div>
      </footer>
    </div>
  );
}
