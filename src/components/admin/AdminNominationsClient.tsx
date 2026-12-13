"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AtSign,
  CheckCircle2,
  CopyCheck,
  ExternalLink,
  GitMerge,
  Loader2,
  Search,
  Trash2,
  X,
  XCircle,
} from "lucide-react";
import { formatDateTime } from "@/lib/utils";

interface AdminNominationItem {
  id: string;
  categoryId: string;
  categoryName: string;
  submittedByUserId: string;
  submittedByUsername: string;
  submittedByDisplayName: string;
  nomineeName: string;
  subtitle: string;
  reason: string;
  discordUsername: string | null;
  imageUrl: string | null;
  externalUrl: string | null;
  status: "PENDING" | "APPROVED" | "MERGED" | "REJECTED";
  approvedNomineeId: string | null;
  approvedNomineeName: string | null;
  adminNote: string | null;
  createdAt: number;
  duplicateGroupKey: string;
  duplicateCount: number;
  otherDuplicateIds: string[];
}

interface OfficialNomineeOption {
  id: string;
  categoryId: string;
  name: string;
  discordUsername: string | null;
}

interface CategoryOption {
  id: string;
  name: string;
}

export function AdminNominationsClient() {
  const [nominations, setNominations] = useState<AdminNominationItem[]>([]);
  const [counts, setCounts] = useState({
    ALL: 0,
    PENDING: 0,
    APPROVED: 0,
    MERGED: 0,
    REJECTED: 0,
  });
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [officialNominees, setOfficialNominees] = useState<
    OfficialNomineeOption[]
  >([]);
  const [loading, setLoading] = useState(true);

  const [statusTab, setStatusTab] = useState<
    "PENDING" | "APPROVED" | "MERGED" | "REJECTED" | "ALL"
  >("PENDING");
  const [filterCat, setFilterCat] = useState("ALL");
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Approve modal state
  const [approveTarget, setApproveTarget] =
    useState<AdminNominationItem | null>(null);
  const [apName, setApName] = useState("");
  const [apSubtitle, setApSubtitle] = useState("");
  const [apDesc, setApDesc] = useState("");
  const [apDiscord, setApDiscord] = useState("");
  const [apImage, setApImage] = useState("");
  const [apExternal, setApExternal] = useState("");
  const [apMergeDups, setApMergeDups] = useState(true);

  // Merge modal state
  const [mergeTarget, setMergeTarget] = useState<AdminNominationItem | null>(
    null
  );
  const [targetOfficialId, setTargetOfficialId] = useState("");
  const [mergeAppendReason, setMergeAppendReason] = useState(false);
  const [mergeAlsoDups, setMergeAlsoDups] = useState(true);

  // Reject modal state
  const [rejectTarget, setRejectTarget] = useState<AdminNominationItem | null>(
    null
  );
  const [rejectNote, setRejectNote] = useState("");

  const [processing, setProcessing] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/nominations");
      const json = await res.json();
      setNominations(json.nominations ?? []);
      setCounts(
        json.counts ?? {
          ALL: 0,
          PENDING: 0,
          APPROVED: 0,
          MERGED: 0,
          REJECTED: 0,
        }
      );
      setCategories(json.categories ?? []);
      setOfficialNominees(json.officialNominees ?? []);
    } catch {
      setError("Không thể tải danh sách đề cử cộng đồng.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nominations.filter((n) => {
      if (statusTab !== "ALL" && n.status !== statusTab) return false;
      if (filterCat !== "ALL" && n.categoryId !== filterCat) return false;
      if (!q) return true;
      return (
        n.nomineeName.toLowerCase().includes(q) ||
        n.reason.toLowerCase().includes(q) ||
        (n.discordUsername ?? "").toLowerCase().includes(q) ||
        n.submittedByUsername.toLowerCase().includes(q)
      );
    });
  }, [nominations, statusTab, filterCat, search]);

  function openApprove(item: AdminNominationItem) {
    setApproveTarget(item);
    setApName(item.nomineeName);
    setApSubtitle(item.subtitle);
    setApDesc(item.reason);
    setApDiscord(item.discordUsername ?? "");
    setApImage(item.imageUrl ?? "");
    setApExternal(item.externalUrl ?? "");
    setApMergeDups(item.otherDuplicateIds.length > 0);
    setError(null);
  }

  function openMerge(item: AdminNominationItem) {
    setMergeTarget(item);
    const sameCatNominees = officialNominees.filter(
      (n) => n.categoryId === item.categoryId
    );
    setTargetOfficialId(sameCatNominees[0]?.id ?? "");
    setMergeAppendReason(false);
    setMergeAlsoDups(item.otherDuplicateIds.length > 0);
    setError(null);
  }

  function openReject(item: AdminNominationItem) {
    setRejectTarget(item);
    setRejectNote("");
    setError(null);
  }

  async function submitApprove(e: React.FormEvent) {
    e.preventDefault();
    if (!approveTarget) return;
    setProcessing(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/nominations/${approveTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "APPROVE",
          nomineeName: apName,
          subtitle: apSubtitle,
          description: apDesc,
          discordUsername: apDiscord.trim() || null,
          imageUrl: apImage.trim() || null,
          externalUrl: apExternal.trim() || null,
          mergeDuplicateIds: apMergeDups
            ? approveTarget.otherDuplicateIds
            : [],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không thể duyệt đề cử.");
        return;
      }

      setApproveTarget(null);
      setToast(
        `Đã duyệt "${apName}" thành đề cử chính thức${
          json.mergedCount > 0
            ? ` và gộp thêm ${json.mergedCount} đề cử trùng lặp`
            : ""
        }!`
      );
      await loadData();
    } finally {
      setProcessing(false);
    }
  }

  async function submitMerge(e: React.FormEvent) {
    e.preventDefault();
    if (!mergeTarget || !targetOfficialId) return;
    setProcessing(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/nominations/${mergeTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "MERGE",
          targetNomineeId: targetOfficialId,
          appendReason: mergeAppendReason,
          mergeDuplicateIds: mergeAlsoDups
            ? mergeTarget.otherDuplicateIds
            : [],
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không thể gộp đề cử.");
        return;
      }

      setMergeTarget(null);
      setToast("Đã gộp đề cử cộng đồng vào đề cử chính thức!");
      await loadData();
    } finally {
      setProcessing(false);
    }
  }

  async function submitReject(e: React.FormEvent) {
    e.preventDefault();
    if (!rejectTarget) return;
    setProcessing(true);
    setError(null);

    try {
      const res = await fetch(`/api/admin/nominations/${rejectTarget.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "REJECT",
          adminNote: rejectNote.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không thể từ chối đề cử.");
        return;
      }
      setRejectTarget(null);
      setToast("Đã từ chối đề cử.");
      await loadData();
    } finally {
      setProcessing(false);
    }
  }

  async function handleDelete(item: AdminNominationItem) {
    if (!window.confirm(`Xóa vĩnh viễn đề cử "${item.nomineeName}"?`)) return;
    const res = await fetch(`/api/admin/nominations/${item.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await loadData();
    }
  }

  const tabs: Array<{
    key: "PENDING" | "APPROVED" | "MERGED" | "REJECTED" | "ALL";
    label: string;
  }> = [
    { key: "PENDING", label: `Chờ duyệt (${counts.PENDING})` },
    { key: "APPROVED", label: `Đã duyệt (${counts.APPROVED})` },
    { key: "MERGED", label: `Đã gộp (${counts.MERGED})` },
    { key: "REJECTED", label: `Từ chối (${counts.REJECTED})` },
    { key: "ALL", label: `Tất cả (${counts.ALL})` },
  ];

  const mergeCategoryNominees = mergeTarget
    ? officialNominees.filter((n) => n.categoryId === mergeTarget.categoryId)
    : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#38bdf8]">
          Kiểm duyệt cộng đồng
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
          Duyệt đề cử từ cộng đồng
        </h1>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-[6px] border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-100"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" strokeWidth={1.75} />
          {toast}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-[6px] border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200"
        >
          {error}
        </div>
      )}

      {/* Tabs & Filters */}
      <div className="surface-card space-y-4 p-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Lọc theo trạng thái duyệt">
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={statusTab === tab.key}
              onClick={() => setStatusTab(tab.key)}
              className={`min-h-[36px] rounded-[4px] px-3 py-1.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] ${
                statusTab === tab.key
                  ? "bg-[#0ea5e9] text-[#0b0e11]"
                  : "border border-white/[0.09] bg-[#182028] text-[#a1adb8] hover:border-white/[0.2] hover:text-[#f8fafc]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="sm:w-72">
            <label htmlFor="nominations-filter-cat" className="sr-only">
              Lọc theo hạng mục
            </label>
            <select
              id="nominations-filter-cat"
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="input-field"
            >
              <option value="ALL">Tất cả hạng mục</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="relative w-full sm:w-72">
            <label htmlFor="nominations-search" className="sr-only">
              Tìm tên đề cử, @discord, lý do
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6e7b88]"
              strokeWidth={1.75}
            />
            <input
              id="nominations-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên đề cử, @discord, lý do..."
              className="input-field pl-9"
            />
          </div>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex h-48 items-center justify-center">
          <Loader2 className="h-7 w-7 animate-spin text-[#38bdf8]" strokeWidth={1.75} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="surface-panel p-10 text-center text-sm text-[#a1adb8]">
          Không có đề cử nào trong mục này.
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div key={item.id} className="surface-card p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-[4px] border border-white/[0.09] bg-[#182028] px-2.5 py-0.5 text-xs font-medium text-[#38bdf8]">
                      {item.categoryName}
                    </span>

                    {item.status === "PENDING" && item.duplicateCount > 1 && (
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 text-[11px] font-medium text-amber-200">
                        <CopyCheck className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Trùng lặp ({item.duplicateCount})
                      </span>
                    )}

                    <span className="text-xs text-[#6e7b88]">
                      Gửi bởi{" "}
                      <strong className="font-medium text-[#a1adb8]">
                        @{item.submittedByUsername}
                      </strong>{" "}
                      ·{" "}
                      <span className="tabular-nums">
                        {formatDateTime(item.createdAt)}
                      </span>
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <h3 className="text-base font-semibold text-[#f8fafc]">
                      {item.nomineeName}
                    </h3>
                    {item.subtitle && (
                      <span className="text-xs font-medium text-[#38bdf8]">
                        · {item.subtitle}
                      </span>
                    )}
                    {item.discordUsername && (
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-white/[0.09] bg-[#182028] px-2 py-0.5 text-xs font-medium text-[#a1adb8]">
                        <AtSign className="h-3 w-3 text-[#38bdf8]" strokeWidth={1.75} />
                        {item.discordUsername}
                      </span>
                    )}
                    {item.externalUrl && (
                      <a
                        href={item.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-[4px] text-xs font-medium text-[#38bdf8] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
                      >
                        Dẫn chứng
                        <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
                      </a>
                    )}
                  </div>

                  <p className="max-w-prose rounded-[6px] border border-white/[0.09] bg-[#0e1217] p-3 text-sm leading-relaxed text-[#a1adb8]">
                    {item.reason}
                  </p>

                  {item.approvedNomineeName && (
                    <p className="text-xs font-medium text-emerald-300">
                      → Đã liên kết tới đề cử chính thức:{" "}
                      {item.approvedNomineeName}
                    </p>
                  )}
                  {item.adminNote && (
                    <p className="text-xs text-[#6e7b88]">
                      Ghi chú: {item.adminNote}
                    </p>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {item.status === "PENDING" && (
                    <>
                      <button
                        type="button"
                        onClick={() => openApprove(item)}
                        className="btn-primary min-h-[38px] px-3.5 py-2 text-xs"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Duyệt &amp; đẩy chính thức
                      </button>

                      <button
                        type="button"
                        onClick={() => openMerge(item)}
                        className="btn-secondary min-h-[38px] px-3 py-2 text-xs"
                      >
                        <GitMerge className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Gộp
                      </button>

                      <button
                        type="button"
                        onClick={() => openReject(item)}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[4px] border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-300 transition-colors duration-150 hover:bg-rose-500/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 active:scale-[0.97]"
                      >
                        <XCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Từ chối
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    title="Xóa bản ghi"
                    aria-label={`Xóa đề cử ${item.nomineeName}`}
                    className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-[4px] border border-white/[0.09] text-[#a1adb8] transition-colors duration-150 hover:border-rose-500/40 hover:text-rose-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-500 active:scale-[0.97]"
                  >
                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Approve Modal */}
      {approveTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="approve-modal-title"
        >
          <div className="surface-panel max-h-[90vh] w-full max-w-xl overflow-y-auto border-white/[0.14] p-6">
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-4">
              <h2
                id="approve-modal-title"
                className="font-display text-lg font-bold text-[#f8fafc]"
              >
                Duyệt thành đề cử chính thức
              </h2>
              <button
                type="button"
                onClick={() => setApproveTarget(null)}
                aria-label="Đóng"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#a1adb8] hover:bg-white/[0.08] hover:text-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={submitApprove} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ap-name"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Tên đề cử *
                  </label>
                  <input
                    id="ap-name"
                    type="text"
                    required
                    value={apName}
                    onChange={(e) => setApName(e.target.value)}
                    className="input-field mt-1.5"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ap-subtitle"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Phụ đề / Vai trò
                  </label>
                  <input
                    id="ap-subtitle"
                    type="text"
                    value={apSubtitle}
                    onChange={(e) => setApSubtitle(e.target.value)}
                    className="input-field mt-1.5"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="ap-discord"
                  className="block text-xs font-medium text-[#38bdf8]"
                >
                  Discord Username (chống tự bình chọn)
                </label>
                <input
                  id="ap-discord"
                  type="text"
                  value={apDiscord}
                  onChange={(e) => setApDiscord(e.target.value)}
                  className="input-field mt-1.5"
                />
              </div>

              <div>
                <label
                  htmlFor="ap-desc"
                  className="block text-xs font-medium text-[#f8fafc]"
                >
                  Mô tả hiển thị khi bình chọn
                </label>
                <textarea
                  id="ap-desc"
                  rows={3}
                  value={apDesc}
                  onChange={(e) => setApDesc(e.target.value)}
                  className="input-field mt-1.5"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="ap-image"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    URL ảnh đại diện
                  </label>
                  <input
                    id="ap-image"
                    type="text"
                    value={apImage}
                    onChange={(e) => setApImage(e.target.value)}
                    className="input-field mt-1.5"
                  />
                </div>
                <div>
                  <label
                    htmlFor="ap-external"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Link dẫn chứng
                  </label>
                  <input
                    id="ap-external"
                    type="text"
                    value={apExternal}
                    onChange={(e) => setApExternal(e.target.value)}
                    className="input-field mt-1.5"
                  />
                </div>
              </div>

              {approveTarget.otherDuplicateIds.length > 0 && (
                <label className="flex cursor-pointer items-center gap-2.5 rounded-[4px] border border-white/[0.09] bg-[#0e1217] p-3 text-xs font-medium text-[#f8fafc]">
                  <input
                    type="checkbox"
                    checked={apMergeDups}
                    onChange={(e) => setApMergeDups(e.target.checked)}
                    className="h-4 w-4 accent-[#0ea5e9]"
                  />
                  <span>
                    Tự động gộp {approveTarget.otherDuplicateIds.length} đề cử
                    trùng lặp khác vào đề cử chính thức mới này
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-2.5 border-t border-white/[0.09] pt-4">
                <button
                  type="button"
                  onClick={() => setApproveTarget(null)}
                  className="btn-secondary min-h-[40px]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="btn-primary min-h-[40px]"
                >
                  {processing && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
                  Xác nhận duyệt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Merge Modal */}
      {mergeTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="merge-modal-title"
        >
          <div className="surface-panel w-full max-w-lg border-white/[0.14] p-6">
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-4">
              <h2
                id="merge-modal-title"
                className="font-display text-lg font-bold text-[#f8fafc]"
              >
                Gộp vào đề cử chính thức có sẵn
              </h2>
              <button
                type="button"
                onClick={() => setMergeTarget(null)}
                aria-label="Đóng"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#a1adb8] hover:bg-white/[0.08] hover:text-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={submitMerge} className="mt-5 space-y-4">
              <p className="text-xs text-[#a1adb8]">
                Đang gộp đề cử{" "}
                <strong className="text-[#f8fafc]">
                  &quot;{mergeTarget.nomineeName}&quot;
                </strong>{" "}
                trong hạng mục{" "}
                <strong className="text-[#38bdf8]">
                  {mergeTarget.categoryName}
                </strong>
                .
              </p>

              {mergeCategoryNominees.length === 0 ? (
                <p className="rounded-[4px] border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
                  Hạng mục này chưa có đề cử chính thức nào. Hãy dùng nút
                  &quot;Duyệt &amp; đẩy chính thức&quot;.
                </p>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="merge-target-select"
                      className="block text-xs font-medium text-[#f8fafc]"
                    >
                      Chọn đề cử chính thức đích *
                    </label>
                    <select
                      id="merge-target-select"
                      required
                      value={targetOfficialId}
                      onChange={(e) => setTargetOfficialId(e.target.value)}
                      className="input-field mt-1.5"
                    >
                      {mergeCategoryNominees.map((nom) => (
                        <option key={nom.id} value={nom.id}>
                          {nom.name}
                          {nom.discordUsername
                            ? ` (@${nom.discordUsername})`
                            : ""}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2.5 text-xs text-[#a1adb8]">
                    <input
                      type="checkbox"
                      checked={mergeAppendReason}
                      onChange={(e) => setMergeAppendReason(e.target.checked)}
                      className="h-4 w-4 accent-[#0ea5e9]"
                    />
                    <span>Nối thêm lý do này vào mô tả của đề cử chính thức</span>
                  </label>

                  {mergeTarget.otherDuplicateIds.length > 0 && (
                    <label className="flex cursor-pointer items-center gap-2.5 rounded-[4px] border border-white/[0.09] bg-[#0e1217] p-3 text-xs font-medium text-[#f8fafc]">
                      <input
                        type="checkbox"
                        checked={mergeAlsoDups}
                        onChange={(e) => setMergeAlsoDups(e.target.checked)}
                        className="h-4 w-4 accent-[#0ea5e9]"
                      />
                      <span>
                        Gộp luôn {mergeTarget.otherDuplicateIds.length} đề cử
                        trùng lặp khác
                      </span>
                    </label>
                  )}
                </>
              )}

              <div className="flex justify-end gap-2.5 border-t border-white/[0.09] pt-4">
                <button
                  type="button"
                  onClick={() => setMergeTarget(null)}
                  className="btn-secondary min-h-[40px]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={processing || mergeCategoryNominees.length === 0}
                  className="btn-primary min-h-[40px]"
                >
                  {processing && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
                  Xác nhận gộp
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {rejectTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reject-modal-title"
        >
          <div className="surface-panel w-full max-w-md border-rose-500/30 p-6">
            <div className="flex items-center justify-between border-b border-white/[0.09] pb-4">
              <h2
                id="reject-modal-title"
                className="font-display text-lg font-bold text-[#f8fafc]"
              >
                Từ chối đề cử
              </h2>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                aria-label="Đóng"
                className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#a1adb8] hover:bg-white/[0.08] hover:text-[#f8fafc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
              >
                <X className="h-4 w-4" strokeWidth={1.75} />
              </button>
            </div>

            <form onSubmit={submitReject} className="mt-5 space-y-4">
              <p className="text-xs text-[#a1adb8]">
                Từ chối đề cử{" "}
                <strong className="text-[#f8fafc]">
                  &quot;{rejectTarget.nomineeName}&quot;
                </strong>
                .
              </p>

              <div>
                <label
                  htmlFor="reject-note"
                  className="block text-xs font-medium text-[#f8fafc]"
                >
                  Lý do / Ghi chú cho người gửi (tùy chọn)
                </label>
                <textarea
                  id="reject-note"
                  rows={3}
                  value={rejectNote}
                  onChange={(e) => setRejectNote(e.target.value)}
                  placeholder="VD: Không đúng tiêu chí hạng mục..."
                  className="input-field mt-1.5"
                />
              </div>

              <div className="flex justify-end gap-2.5 border-t border-white/[0.09] pt-4">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="btn-secondary min-h-[40px]"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="btn-danger min-h-[40px]"
                >
                  {processing && <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />}
                  Từ chối
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
