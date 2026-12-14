"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Crown,
  ExternalLink,
  LayoutGrid,
  Loader2,
  Lock,
  Vote,
} from "lucide-react";
import type { PublicCategoryWithNominees } from "@/lib/awards";
import { isSelfVote } from "@/lib/discord";
import { cn } from "@/lib/utils";

interface CategoryVotingClientProps {
  category: PublicCategoryWithNominees;
  categoryIndex: number;
  totalCategories: number;
  prevSlug: string | null;
  nextSlug: string | null;
  userDiscordUsername: string | null;
  isAuthenticated: boolean;
  votingStatus: "UPCOMING" | "OPEN" | "CLOSED";
  allowVoteChange: boolean;
  showWinners: boolean;
}

export function CategoryVotingClient({
  category,
  categoryIndex,
  totalCategories,
  prevSlug,
  nextSlug,
  userDiscordUsername,
  isAuthenticated,
  votingStatus,
  allowVoteChange,
  showWinners,
}: CategoryVotingClientProps) {
  const router = useRouter();
  const [votedNomineeId, setVotedNomineeId] = useState<string | null>(
    category.votedNomineeId
  );
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const isCategoryOpen =
    votingStatus === "OPEN" && category.status === "PUBLISHED";
  const hasVoted = Boolean(votedNomineeId);

  async function handleVote(nomineeId: string) {
    if (!isAuthenticated) {
      router.push(`/login?callbackUrl=/vote/${category.slug}`);
      return;
    }

    if (!isCategoryOpen) return;
    if (hasVoted && !allowVoteChange) {
      setFeedback({
        type: "error",
        message: "Ban Tổ Chức đã khóa tính năng đổi phiếu bình chọn.",
      });
      return;
    }

    setSubmittingId(nomineeId);
    setFeedback(null);

    try {
      const res = await fetch("/api/votes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId: category.id,
          nomineeId,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setFeedback({
          type: "error",
          message: data.error || "Không thể ghi nhận phiếu bầu.",
        });
        return;
      }

      setVotedNomineeId(nomineeId);
      const chosen = category.nominees.find((n) => n.id === nomineeId);
      setFeedback({
        type: "success",
        message: `Đã ghi nhận bình chọn của bạn cho "${chosen?.name ?? "đề cử"}".`,
      });
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Lỗi kết nối mạng. Vui lòng thử lại.",
      });
    } finally {
      setSubmittingId(null);
    }
  }

  return (
    <div className="space-y-8 pb-24">
      {/* Category Header */}
      <div className="surface-panel overflow-hidden">
        {category.coverImage && (
          <div className="relative aspect-[16/7] max-h-[340px] w-full overflow-hidden border-b border-white/[0.09] bg-[#0b0e11] sm:aspect-[21/8]">
            <img
              src={category.coverImage}
              alt={`Banner ${category.name}`}
              className="h-full w-full object-cover object-center"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#11161b]/90 to-transparent" />
          </div>
        )}

        <div className="p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="rounded-[4px] border border-[#38bdf8]/35 bg-[#0ea5e9]/10 px-2.5 py-1 text-xs font-semibold tabular-nums text-[#38bdf8]">
                Hạng mục {String(categoryIndex + 1).padStart(2, "0")} /{" "}
                {String(totalCategories).padStart(2, "0")}
              </span>
              <span className="rounded-[4px] border border-white/[0.09] bg-[#182028] px-2.5 py-1 text-xs font-medium text-[#a1adb8]">
                {category.groupName}
              </span>
            </div>

            <Link href="/vote" className="btn-secondary py-1.5 text-xs">
              <LayoutGrid className="h-3.5 w-3.5 text-[#a1adb8]" strokeWidth={1.75} />
              Tất cả hạng mục
            </Link>
          </div>

          <h1 className="font-display mt-4 text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-2.5 max-w-prose text-sm leading-relaxed text-[#a1adb8] sm:text-base">
              {category.description}
            </p>
          )}

          {!isCategoryOpen && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-[4px] border border-amber-500/30 bg-amber-500/10 px-3.5 py-2 text-xs font-medium text-amber-200">
              <Lock className="h-3.5 w-3.5 text-amber-400" strokeWidth={1.75} />
              {votingStatus === "UPCOMING"
                ? "Cổng bình chọn chưa mở."
                : "Cổng bình chọn cho hạng mục này đã đóng."}
            </div>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={cn(
            "flex items-center gap-3 rounded-[6px] border px-4 py-3.5 text-sm font-medium",
            feedback.type === "success"
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-100"
              : "border-rose-500/35 bg-rose-500/10 text-rose-100"
          )}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" strokeWidth={1.75} />
          ) : (
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-400" strokeWidth={1.75} />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      {/* Nominees Grid */}
      {category.nominees.length === 0 ? (
        <div className="surface-panel p-12 text-center">
          <p className="text-sm text-[#a1adb8]">
            Hạng mục này hiện chưa có đề cử nào.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {category.nominees.map((nominee) => {
            const isSelected = votedNomineeId === nominee.id;
            const isSelf = isSelfVote(
              userDiscordUsername,
              nominee.discordUsername
            );
            const isWinner =
              showWinners && category.winnerNomineeId === nominee.id;
            const isLoading = submittingId === nominee.id;
            const cannotChange = hasVoted && !isSelected && !allowVoteChange;
            const disabled =
              !isCategoryOpen || isSelf || isLoading || cannotChange;

            return (
              <div
                key={nominee.id}
                className={cn(
                  "group relative flex flex-col overflow-hidden rounded-[8px] border bg-[#11161b] transition-colors duration-150",
                  isSelected
                    ? "border-[#38bdf8]"
                    : isWinner
                      ? "border-[#38bdf8]/70"
                      : "border-white/[0.09] hover:border-white/[0.2]"
                )}
              >
                {/* Artwork */}
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-white/[0.09] bg-[#0b0e11]">
                  {nominee.imageUrl ? (
                    <img
                      src={nominee.imageUrl}
                      alt={nominee.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-[#182028] font-display text-2xl font-bold text-[#6e7b88]">
                      {nominee.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  {/* Top Badges */}
                  {(isWinner || isSelected) && (
                    <div className="absolute left-3 right-3 top-3 flex items-start justify-between gap-2">
                      {isWinner ? (
                        <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0ea5e9] px-2.5 py-1 text-xs font-bold text-[#0b0e11]">
                          <Crown className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Quán quân
                        </span>
                      ) : (
                        <span />
                      )}

                      {isSelected && (
                        <span className="inline-flex items-center gap-1.5 rounded-[4px] bg-emerald-500 px-2.5 py-1 text-xs font-bold text-[#0b0e11]">
                          <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Đã bình chọn
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Details */}
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-semibold text-[#f8fafc]">
                          {nominee.name}
                        </h3>
                        {nominee.subtitle && (
                          <p className="mt-0.5 text-xs font-medium text-[#38bdf8]">
                            {nominee.subtitle}
                          </p>
                        )}
                      </div>

                      {nominee.externalUrl && (
                        <a
                          href={nominee.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Xem chi tiết"
                          aria-label={`Xem chi tiết ${nominee.name}`}
                          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-white/[0.09] text-[#a1adb8] transition-colors duration-150 hover:border-white/[0.2] hover:text-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
                        >
                          <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
                        </a>
                      )}
                    </div>

                    {nominee.discordUsername && (
                      <p className="mt-2 inline-flex items-center rounded-[4px] border border-white/[0.09] bg-[#182028] px-2 py-0.5 text-[11px] font-medium text-[#a1adb8]">
                        @{nominee.discordUsername}
                      </p>
                    )}

                    {nominee.description && (
                      <p className="mt-3 text-sm leading-relaxed text-[#a1adb8]">
                        {nominee.description}
                      </p>
                    )}
                  </div>

                  {/* Action Button */}
                  <div className="mt-5 pt-2">
                    {isSelf ? (
                      <div className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[4px] border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs font-medium text-amber-200">
                        <Ban className="h-4 w-4 shrink-0 text-amber-400" strokeWidth={1.75} />
                        Không thể tự bình chọn
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={disabled}
                        onClick={() => handleVote(nominee.id)}
                        className={cn(
                          "min-h-[44px] w-full",
                          isSelected
                            ? "inline-flex items-center justify-center gap-2 rounded-[4px] border border-[#38bdf8]/60 bg-[#0ea5e9]/15 px-4 py-2.5 text-sm font-semibold text-[#38bdf8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
                            : disabled
                              ? "inline-flex cursor-not-allowed items-center justify-center gap-2 rounded-[4px] border border-white/[0.09] bg-[#182028] px-4 py-2.5 text-sm font-medium text-[#6e7b88]"
                              : "btn-primary"
                        )}
                      >
                        {isLoading ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                            Đang gửi phiếu...
                          </>
                        ) : isSelected ? (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-[#38bdf8]" strokeWidth={1.75} />
                            Đã chọn đề cử này
                          </>
                        ) : !isAuthenticated ? (
                          <>
                            <Vote className="h-4 w-4" strokeWidth={1.75} />
                            Đăng nhập để bình chọn
                          </>
                        ) : cannotChange ? (
                          <>
                            <Lock className="h-4 w-4" strokeWidth={1.75} />
                            Đã khóa đổi phiếu
                          </>
                        ) : (
                          <>
                            <Vote className="h-4 w-4" strokeWidth={1.75} />
                            {hasVoted ? "Đổi sang đề cử này" : "Bình chọn"}
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Sticky Bottom Progression Bar */}
      <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-3xl -translate-x-1/2 rounded-[8px] border border-white/[0.14] bg-[#11161b]/95 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center justify-between gap-3">
          {prevSlug ? (
            <Link
              href={`/vote/${prevSlug}`}
              className="btn-secondary min-h-[44px] px-3.5 py-2 text-xs sm:text-sm"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">Hạng mục trước</span>
              <span className="sm:hidden">Trước</span>
            </Link>
          ) : (
            <span className="inline-flex min-h-[44px] items-center gap-2 rounded-[4px] border border-white/[0.06] px-3.5 py-2 text-xs font-medium text-[#6e7b88]">
              <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
              <span className="hidden sm:inline">Hạng mục đầu</span>
            </span>
          )}

          <div className="text-center">
            <p className="text-xs font-semibold tabular-nums text-[#f8fafc]">
              {categoryIndex + 1} / {totalCategories}
            </p>
            <p className="hidden text-[11px] text-[#a1adb8] sm:block">
              {votedNomineeId ? "Đã hoàn thành hạng mục này" : "Chưa bình chọn"}
            </p>
          </div>

          {nextSlug ? (
            <Link
              href={`/vote/${nextSlug}`}
              className="btn-primary min-h-[44px] px-4 py-2 text-xs sm:text-sm"
            >
              <span className="hidden sm:inline">Hạng mục tiếp theo</span>
              <span className="sm:hidden">Tiếp theo</span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          ) : (
            <Link
              href="/my-votes"
              className="btn-primary min-h-[44px] px-4 py-2 text-xs sm:text-sm"
            >
              Xem phiếu của tôi
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
