"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Search,
  Users,
} from "lucide-react";
import type { PublicCategoryWithNominees } from "@/lib/awards";
import { cn } from "@/lib/utils";

interface CategoriesHubClientProps {
  categories: PublicCategoryWithNominees[];
  showWinners: boolean;
  isAuthenticated: boolean;
}

export function CategoriesHubClient({
  categories,
  showWinners,
  isAuthenticated,
}: CategoriesHubClientProps) {
  const [search, setSearch] = useState("");
  const [selectedGroup, setSelectedGroup] = useState<string>("ALL");

  const groups = useMemo(() => {
    const set = new Set<string>();
    for (const c of categories) {
      set.add(c.groupName);
    }
    return ["ALL", ...Array.from(set)];
  }, [categories]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return categories.filter((cat) => {
      if (selectedGroup !== "ALL" && cat.groupName !== selectedGroup) {
        return false;
      }
      if (!q) return true;
      const inCat =
        cat.name.toLowerCase().includes(q) ||
        cat.description.toLowerCase().includes(q);
      const inNominees = cat.nominees.some(
        (n) =>
          n.name.toLowerCase().includes(q) ||
          n.subtitle.toLowerCase().includes(q)
      );
      return inCat || inNominees;
    });
  }, [categories, search, selectedGroup]);

  const publishedCount = categories.filter(
    (c) => c.status === "PUBLISHED"
  ).length;
  const votedCount = categories.filter((c) => Boolean(c.votedNomineeId)).length;
  const progressPct =
    categories.length > 0
      ? Math.round((votedCount / categories.length) * 100)
      : 0;

  return (
    <div className="space-y-8">
      {/* Page-Level Control Bar */}
      <div className="surface-panel p-5 sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-medium text-[#38bdf8]">
              Tiến độ bình chọn
            </p>
            <h2 className="font-display mt-1 text-xl font-bold tracking-tight text-[#f8fafc]">
              {isAuthenticated
                ? `Đã hoàn thành ${votedCount} / ${categories.length} hạng mục`
                : `${publishedCount} hạng mục đang mở bình chọn`}
            </h2>
          </div>

          {!isAuthenticated ? (
            <Link
              href="/login?callbackUrl=/vote"
              className="btn-primary min-h-[44px]"
            >
              Đăng nhập Discord để bình chọn
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </Link>
          ) : (
            <Link
              href="/my-votes"
              className="btn-secondary min-h-[44px]"
            >
              Xem tổng kết phiếu bầu ({votedCount})
            </Link>
          )}
        </div>

        {isAuthenticated && (
          <div className="mt-4">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#182028]">
              <div
                className="h-full rounded-full bg-[#0ea5e9] transition-[width] duration-200 ease-out"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Search & Group Tabs */}
        <div className="mt-5 flex flex-col gap-4 border-t border-white/[0.09] pt-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo nhóm hạng mục">
            {groups.map((grp) => (
              <button
                key={grp}
                type="button"
                role="tab"
                aria-selected={selectedGroup === grp}
                onClick={() => setSelectedGroup(grp)}
                className={cn(
                  "min-h-[36px] rounded-[4px] px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]",
                  selectedGroup === grp
                    ? "bg-[#0ea5e9] text-[#0b0e11]"
                    : "border border-white/[0.09] bg-[#182028] text-[#a1adb8] hover:border-white/[0.2] hover:text-[#f8fafc]"
                )}
              >
                {grp === "ALL" ? "Tất cả" : grp}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <label htmlFor="category-search" className="sr-only">
              Tìm hạng mục hoặc đề cử
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e7b88]"
              strokeWidth={1.75}
            />
            <input
              id="category-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm hạng mục hoặc đề cử..."
              className="input-field pl-9"
            />
          </div>
        </div>
      </div>

      {/* Categories Grid */}
      {filtered.length === 0 ? (
        <div className="surface-panel p-12 text-center">
          <p className="text-sm font-medium text-[#a1adb8]">
            Không tìm thấy hạng mục phù hợp.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((cat, idx) => {
            const votedNominee = cat.nominees.find(
              (n) => n.id === cat.votedNomineeId
            );
            const winnerNominee = showWinners
              ? cat.nominees.find((n) => n.id === cat.winnerNomineeId)
              : undefined;

            return (
              <Link
                key={cat.id}
                href={`/vote/${cat.slug}`}
                className={cn(
                  "group flex flex-col justify-between overflow-hidden rounded-[6px] border bg-[#11161b] p-5 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]",
                  votedNominee
                    ? "border-emerald-500/35 hover:border-emerald-400/55"
                    : "border-white/[0.09] hover:border-[#38bdf8]/50 hover:bg-[#182028]"
                )}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-[4px] border border-white/[0.09] bg-[#182028] px-2.5 py-0.5 text-xs font-medium text-[#a1adb8]">
                      {cat.groupName}
                    </span>
                    <span className="text-xs font-medium tabular-nums text-[#6e7b88]">
                      #{String(idx + 1).padStart(2, "0")}
                    </span>
                  </div>

                  {cat.coverImage && (
                    <div className="mt-4 aspect-[16/9] w-full overflow-hidden rounded-[4px] border border-white/[0.09] bg-[#0b0e11]">
                      <img
                        src={cat.coverImage}
                        alt={cat.name}
                        className="h-full w-full object-contain"
                      />
                    </div>
                  )}

                  <h3 className="mt-4 text-base font-semibold tracking-tight text-[#f8fafc] transition-colors duration-150 group-hover:text-[#38bdf8]">
                    {cat.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#a1adb8]">
                    {cat.description || "Bình chọn cho gương mặt xuất sắc nhất."}
                  </p>
                </div>

                <div className="mt-5 space-y-2.5 border-t border-white/[0.09] pt-3.5">
                  {winnerNominee && (
                    <div className="flex items-center gap-2 rounded-[4px] border border-[#38bdf8]/35 bg-[#0ea5e9]/10 px-3 py-1.5 text-xs font-medium text-[#f8fafc]">
                      <Crown className="h-3.5 w-3.5 shrink-0 text-[#38bdf8]" strokeWidth={1.75} />
                      <span className="truncate">
                        Quán quân: {winnerNominee.name}
                      </span>
                    </div>
                  )}

                  {votedNominee ? (
                    <div className="flex items-center justify-between gap-2 rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-200">
                      <span className="flex items-center gap-1.5 truncate">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" strokeWidth={1.75} />
                        <span className="truncate">
                          Đã chọn: {votedNominee.name}
                        </span>
                      </span>
                      <span className="shrink-0 text-emerald-300">Đổi</span>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs font-medium">
                      <span className="inline-flex items-center gap-1.5 tabular-nums text-[#a1adb8]">
                        <Users className="h-3.5 w-3.5 text-[#6e7b88]" strokeWidth={1.75} />
                        {cat.nominees.length} đề cử
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#38bdf8]">
                        Vào bình chọn
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
