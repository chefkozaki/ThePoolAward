"use client";

import { useMemo, useState } from "react";
import { AtSign, Check, CopyPlus, Search, X } from "lucide-react";
import { normalizeDiscordUsername } from "@/lib/discord";

export interface ReusableNomineeOption {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  subtitle: string;
  description?: string;
  discordUsername: string | null;
  imageUrl: string | null;
  externalUrl: string | null;
  sourceLabel?: string;
}

export function getNomineeIdentityKey(
  name: string,
  discordUsername?: string | null
): string {
  const normDiscord = normalizeDiscordUsername(discordUsername);
  if (normDiscord) {
    return `discord::${normDiscord}`;
  }
  const normName = name.trim().toLowerCase().replace(/\s+/g, " ");
  return `name::${normName}`;
}

interface CandidateNominee extends ReusableNomineeOption {
  identityKey: string;
  otherCategoryIds: string[];
  otherCategoryNames: string[];
  alreadyInCurrentCategory: boolean;
}

interface NomineeReusePickerProps {
  options: ReusableNomineeOption[];
  currentCategoryId: string;
  selectedSource: { id: string; name: string; categoryName: string } | null;
  onSelect: (option: ReusableNomineeOption) => void;
  onClear: () => void;
  disabled?: boolean;
  title?: string;
  selectedHint?: string;
}

export function NomineeReusePicker({
  options,
  currentCategoryId,
  selectedSource,
  onSelect,
  onClear,
  disabled = false,
  title = "Chọn lại đề cử từ hạng mục khác",
  selectedHint = "Bạn vẫn có thể chỉnh sửa mọi thông tin trước khi lưu.",
}: NomineeReusePickerProps) {
  const [expanded, setExpanded] = useState(false);
  const [search, setSearch] = useState("");
  const [sourceCategoryFilter, setSourceCategoryFilter] = useState("ALL");

  const { candidates, otherCategories } = useMemo(() => {
    const existingInCurrentCategory = new Set<string>();
    for (const opt of options) {
      if (opt.categoryId === currentCategoryId) {
        existingInCurrentCategory.add(
          getNomineeIdentityKey(opt.name, opt.discordUsername)
        );
      }
    }

    const grouped = new Map<string, CandidateNominee>();

    for (const opt of options) {
      if (opt.categoryId === currentCategoryId) continue;

      const key = getNomineeIdentityKey(opt.name, opt.discordUsername);
      const existing = grouped.get(key);

      if (!existing) {
        grouped.set(key, {
          ...opt,
          identityKey: key,
          otherCategoryIds: [opt.categoryId],
          otherCategoryNames: [opt.categoryName],
          alreadyInCurrentCategory: existingInCurrentCategory.has(key),
        });
      } else {
        if (!existing.otherCategoryIds.includes(opt.categoryId)) {
          existing.otherCategoryIds.push(opt.categoryId);
        }
        if (!existing.otherCategoryNames.includes(opt.categoryName)) {
          existing.otherCategoryNames.push(opt.categoryName);
        }
        if (!existing.imageUrl && opt.imageUrl) {
          existing.imageUrl = opt.imageUrl;
        }
        if (!existing.discordUsername && opt.discordUsername) {
          existing.discordUsername = opt.discordUsername;
        }
        if (!existing.subtitle && opt.subtitle) {
          existing.subtitle = opt.subtitle;
        }
        if (!existing.description && opt.description) {
          existing.description = opt.description;
        }
        if (!existing.externalUrl && opt.externalUrl) {
          existing.externalUrl = opt.externalUrl;
        }
      }
    }

    const sortedCandidates = Array.from(grouped.values()).sort((a, b) => {
      if (a.alreadyInCurrentCategory !== b.alreadyInCurrentCategory) {
        return a.alreadyInCurrentCategory ? 1 : -1;
      }
      return a.name.localeCompare(b.name, "vi");
    });

    const catMap = new Map<string, string>();
    for (const cand of sortedCandidates) {
      cand.otherCategoryIds.forEach((cid, idx) => {
        if (!catMap.has(cid)) {
          catMap.set(cid, cand.otherCategoryNames[idx] ?? cid);
        }
      });
    }

    return {
      candidates: sortedCandidates,
      otherCategories: Array.from(catMap.entries()).map(([id, name]) => ({
        id,
        name,
      })),
    };
  }, [options, currentCategoryId]);

  const effectiveCategoryFilter = useMemo(() => {
    if (
      sourceCategoryFilter !== "ALL" &&
      !otherCategories.some((cat) => cat.id === sourceCategoryFilter)
    ) {
      return "ALL";
    }
    return sourceCategoryFilter;
  }, [sourceCategoryFilter, otherCategories]);

  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    return candidates.filter((cand) => {
      if (
        effectiveCategoryFilter !== "ALL" &&
        !cand.otherCategoryIds.includes(effectiveCategoryFilter)
      ) {
        return false;
      }
      if (!q) return true;
      return (
        cand.name.toLowerCase().includes(q) ||
        cand.subtitle.toLowerCase().includes(q) ||
        (cand.discordUsername ?? "").toLowerCase().includes(q) ||
        cand.otherCategoryNames.some((cName) =>
          cName.toLowerCase().includes(q)
        )
      );
    });
  }, [candidates, effectiveCategoryFilter, search]);

  if (candidates.length === 0 && !selectedSource) {
    return null;
  }

  return (
    <div className="rounded-[6px] border border-white/[0.09] bg-[#0e1217] p-3.5">
      {selectedSource ? (
        <div className="flex flex-col gap-2.5 rounded-[4px] border border-[#0ea5e9]/35 bg-[#0ea5e9]/10 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-medium text-[#38bdf8]">
              <Check className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
              <span>
                Đã điền từ &quot;{selectedSource.name}&quot; (
                {selectedSource.categoryName})
              </span>
            </p>
            <p className="mt-0.5 text-[11px] text-[#a1adb8]">{selectedHint}</p>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-1.5">
            {candidates.length > 0 && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => setExpanded((prev) => !prev)}
                className="btn-secondary min-h-[32px] px-2.5 py-1 text-xs"
              >
                {expanded ? "Thu gọn" : "Đổi đề cử"}
              </button>
            )}
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setExpanded(false);
                setSearch("");
                onClear();
              }}
              className="inline-flex min-h-[32px] items-center gap-1 rounded-[4px] border border-white/[0.09] bg-[#182028] px-2.5 py-1 text-xs font-medium text-[#a1adb8] transition-colors hover:border-white/[0.2] hover:text-[#f8fafc] disabled:opacity-50"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              Xóa &amp; nhập mới
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CopyPlus
              className="h-4 w-4 shrink-0 text-[#38bdf8]"
              strokeWidth={1.75}
            />
            <span className="text-xs font-medium text-[#f8fafc]">{title}</span>
            <span className="rounded-[4px] border border-white/[0.09] bg-[#182028] px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-[#a1adb8]">
              {candidates.length}
            </span>
          </div>
          <button
            type="button"
            disabled={disabled}
            onClick={() => setExpanded((prev) => !prev)}
            className="btn-secondary min-h-[32px] px-2.5 py-1 text-xs"
          >
            {expanded ? "Thu gọn" : "Chọn đề cử"}
          </button>
        </div>
      )}

      {expanded && (
        <div className="mt-3 space-y-2.5 border-t border-white/[0.09] pt-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6e7b88]"
                strokeWidth={1.75}
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm theo tên, @discord hoặc hạng mục..."
                aria-label="Tìm đề cử từ hạng mục khác"
                className="input-field py-1.5 pl-8 text-xs"
              />
            </div>

            {otherCategories.length >= 2 && (
              <select
                value={effectiveCategoryFilter}
                onChange={(e) => setSourceCategoryFilter(e.target.value)}
                aria-label="Lọc theo hạng mục nguồn"
                className="input-field py-1.5 text-xs sm:w-52"
              >
                <option value="ALL">Tất cả hạng mục nguồn</option>
                {otherCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {filteredCandidates.length === 0 ? (
            <p className="py-4 text-center text-xs text-[#a1adb8]">
              Không tìm thấy đề cử phù hợp.
            </p>
          ) : (
            <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
              {filteredCandidates.map((cand) => (
                <button
                  key={cand.identityKey}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    onSelect(cand);
                    setExpanded(false);
                    setSearch("");
                  }}
                  className="flex w-full items-start gap-3 rounded-[4px] border border-white/[0.07] bg-[#11161b] p-2.5 text-left transition-colors hover:border-[#0ea5e9]/50 hover:bg-[#182028] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] disabled:opacity-50"
                >
                  {cand.imageUrl ? (
                    <img
                      src={cand.imageUrl}
                      alt={cand.name}
                      className="h-9 w-9 shrink-0 rounded-[4px] object-cover ring-1 ring-white/[0.1]"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-white/[0.09] bg-[#182028] text-[11px] font-semibold text-[#a1adb8]">
                      {cand.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-semibold text-[#f8fafc]">
                        {cand.name}
                      </span>

                      {cand.discordUsername && (
                        <span className="inline-flex items-center gap-0.5 rounded-[4px] border border-white/[0.09] bg-[#182028] px-1.5 py-0.5 text-[10px] font-medium text-[#38bdf8]">
                          <AtSign className="h-2.5 w-2.5" strokeWidth={1.75} />
                          {cand.discordUsername}
                        </span>
                      )}

                      {cand.alreadyInCurrentCategory && (
                        <span className="rounded-[4px] border border-amber-500/35 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-200">
                          Đã có ở hạng mục này
                        </span>
                      )}

                      {cand.sourceLabel && (
                        <span className="rounded-[4px] border border-white/[0.09] bg-[#0e1217] px-1.5 py-0.5 text-[10px] font-medium text-[#a1adb8]">
                          {cand.sourceLabel}
                        </span>
                      )}
                    </div>

                    {cand.subtitle && (
                      <p className="mt-0.5 truncate text-[11px] text-[#a1adb8]">
                        {cand.subtitle}
                      </p>
                    )}

                    <p className="mt-0.5 truncate text-[11px] text-[#6e7b88]">
                      Từ: {cand.otherCategoryNames.join(", ")}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
