"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AtSign,
  CheckCircle2,
  Clock,
  CopyPlus,
  GitMerge,
  Loader2,
  LogIn,
  Send,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import {
  NomineeReusePicker,
  getNomineeIdentityKey,
  type ReusableNomineeOption,
} from "@/components/NomineeReusePicker";
import { normalizeDiscordUsername } from "@/lib/discord";
import { formatDateTime } from "@/lib/utils";

export interface NominateCategoryOption {
  id: string;
  name: string;
  slug: string;
  groupName: string;
}

export interface MyNominationItem {
  id: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string | null;
  nomineeName: string;
  subtitle: string;
  reason: string;
  discordUsername: string | null;
  imageUrl: string | null;
  externalUrl: string | null;
  status: "PENDING" | "APPROVED" | "MERGED" | "REJECTED";
  approvedNomineeName: string | null;
  adminNote: string | null;
  createdAt: number;
}

interface NominateClientProps {
  categories: NominateCategoryOption[];
  existingNominees: ReusableNomineeOption[];
  initialNominations: MyNominationItem[];
  isAuthenticated: boolean;
  isNominationsOpen: boolean;
  nominationsEndAt: number | null;
}

export function NominateClient({
  categories,
  existingNominees,
  initialNominations,
  isAuthenticated,
  isNominationsOpen,
  nominationsEndAt,
}: NominateClientProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [nominations, setNominations] =
    useState<MyNominationItem[]>(initialNominations);
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [nomineeName, setNomineeName] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [discordUsername, setDiscordUsername] = useState("");
  const [reason, setReason] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [externalUrl, setExternalUrl] = useState("");
  const [reusedFrom, setReusedFrom] = useState<{
    id: string;
    name: string;
    categoryName: string;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const normalizedDiscord = normalizeDiscordUsername(discordUsername);

  const reusableOptions = useMemo<ReusableNomineeOption[]>(() => {
    const myNonRejected: ReusableNomineeOption[] = nominations
      .filter((n) => n.status !== "REJECTED")
      .map((n) => ({
        id: n.id,
        categoryId: n.categoryId,
        categoryName: n.categoryName,
        name: n.nomineeName,
        subtitle: n.subtitle,
        discordUsername: n.discordUsername,
        imageUrl: n.imageUrl,
        externalUrl: n.externalUrl,
        sourceLabel: "Đề cử bạn đã gửi",
      }));

    return [...existingNominees, ...myNonRejected];
  }, [existingNominees, nominations]);

  const existsInCurrentCategory = useMemo(() => {
    if (!nomineeName.trim() || !categoryId) return false;
    const key = getNomineeIdentityKey(nomineeName, discordUsername);
    return reusableOptions.some(
      (opt) =>
        opt.categoryId === categoryId &&
        getNomineeIdentityKey(opt.name, opt.discordUsername) === key
    );
  }, [nomineeName, discordUsername, categoryId, reusableOptions]);

  function applyReusableNominee(opt: ReusableNomineeOption) {
    setNomineeName(opt.name);
    setSubtitle(opt.subtitle);
    setDiscordUsername(opt.discordUsername ?? "");
    setImageUrl(
      opt.imageUrl && opt.imageUrl.length <= 500000 ? opt.imageUrl : ""
    );
    setExternalUrl(
      opt.externalUrl && /^https?:\/\//i.test(opt.externalUrl)
        ? opt.externalUrl
        : ""
    );
    setReusedFrom({
      id: opt.id,
      name: opt.name,
      categoryName: opt.categoryName,
    });
  }

  function clearReusedNominee() {
    setNomineeName("");
    setSubtitle("");
    setDiscordUsername("");
    setImageUrl("");
    setExternalUrl("");
    setReusedFrom(null);
  }

  function handleReuseFromMyNomination(item: MyNominationItem) {
    const itemKey = getNomineeIdentityKey(item.nomineeName, item.discordUsername);
    const targetCategory =
      categories.find(
        (c) =>
          c.id !== item.categoryId &&
          !reusableOptions.some(
            (opt) =>
              opt.categoryId === c.id &&
              getNomineeIdentityKey(opt.name, opt.discordUsername) === itemKey
          )
      ) ??
      categories.find((c) => c.id !== item.categoryId) ??
      categories[0];

    if (targetCategory) {
      setCategoryId(targetCategory.id);
    }

    applyReusableNominee({
      id: item.id,
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      name: item.nomineeName,
      subtitle: item.subtitle,
      discordUsername: item.discordUsername,
      imageUrl: item.imageUrl,
      externalUrl: item.externalUrl,
      sourceLabel: "Đề cử bạn đã gửi",
    });
    setFeedback(null);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function refreshMyNominations() {
    const res = await fetch("/api/nominations");
    if (res.ok) {
      const json = await res.json();
      setNominations(json.nominations ?? []);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/nominations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          categoryId,
          nomineeName,
          subtitle,
          discordUsername: discordUsername.trim() || null,
          reason,
          imageUrl: imageUrl.trim() || null,
          externalUrl: externalUrl.trim() || null,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: json.error || "Không thể gửi đề cử.",
        });
        return;
      }

      setFeedback({
        type: "success",
        message: `Đã gửi đề cử "${nomineeName}"! Ban Tổ Chức sẽ xem xét và đưa vào danh sách bình chọn chính thức.`,
      });
      setNomineeName("");
      setSubtitle("");
      setDiscordUsername("");
      setReason("");
      setImageUrl("");
      setExternalUrl("");
      setReusedFrom(null);
      await refreshMyNominations();
    } catch {
      setFeedback({
        type: "error",
        message: "Lỗi kết nối mạng. Vui lòng thử lại.",
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Status Banner */}
      <div className="surface-panel p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-white/[0.1] bg-[#182028]">
              <Sparkles className="h-5 w-5 text-[#38bdf8]" strokeWidth={1.75} />
            </div>
            <div>
              <p className="text-xs font-medium text-[#38bdf8]">
                {isNominationsOpen
                  ? "Đang mở nhận đề cử"
                  : "Cổng đề cử đã đóng"}
              </p>
              <h2 className="mt-1 text-base font-semibold text-[#f8fafc] sm:text-lg">
                {isNominationsOpen
                  ? "Đề xuất gương mặt và khoảnh khắc xứng đáng nhất INTERPOOL"
                  : "Ban Tổ Chức đã ngừng tiếp nhận đề cử mới"}
              </h2>
              {nominationsEndAt && (
                <p className="mt-1 text-xs text-[#a1adb8]">
                  Hạn chót nhận đề cử:{" "}
                  <strong className="font-medium tabular-nums text-[#f8fafc]">
                    {formatDateTime(nominationsEndAt)}
                  </strong>
                </p>
              )}
            </div>
          </div>

          <Link
            href="/vote"
            className="btn-secondary min-h-[44px] shrink-0 text-xs"
          >
            Xem hạng mục bình chọn
          </Link>
        </div>
      </div>

      {/* Form or Sign-In Prompt */}
      {!isAuthenticated ? (
        <div className="surface-panel p-10 text-center">
          <Sparkles className="mx-auto h-10 w-10 text-[#38bdf8]" strokeWidth={1.75} />
          <h3 className="font-display mt-4 text-xl font-bold text-[#f8fafc]">
            Đăng nhập Discord để gửi đề cử
          </h3>
          <p className="mx-auto mt-2 max-w-prose text-sm text-[#a1adb8]">
            Mỗi thành viên INTERPOOL có thể gửi tối đa 5 đề cử cho mỗi hạng mục.
            Hãy đăng nhập để bắt đầu.
          </p>
          <Link
            href="/login?callbackUrl=/nominate"
            className="btn-primary mt-6 min-h-[44px] px-5 py-2.5"
          >
            <LogIn className="h-4 w-4" strokeWidth={1.75} />
            Đăng nhập Discord
          </Link>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-5">
          {/* Form */}
          <div className="lg:col-span-3">
            <form
              ref={formRef}
              onSubmit={handleSubmit}
              className="surface-panel space-y-5 p-6 sm:p-7"
            >
              <div>
                <h3 className="font-display text-lg font-bold text-[#f8fafc]">
                  Biểu mẫu gửi đề cử mới
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#a1adb8]">
                  Ghi rõ <code className="text-[#38bdf8]">@discord</code> của
                  người được đề cử (nếu là thành viên) để tránh trùng lặp và hỗ
                  trợ chống tự bình chọn.
                </p>
              </div>

              {feedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`flex items-start gap-2.5 rounded-[6px] border px-4 py-3 text-xs font-medium ${
                    feedback.type === "success"
                      ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-100"
                      : "border-rose-500/35 bg-rose-500/10 text-rose-100"
                  }`}
                >
                  {feedback.type === "success" ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" strokeWidth={1.75} />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" strokeWidth={1.75} />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              <div>
                <label
                  htmlFor="nom-category"
                  className="block text-xs font-medium text-[#f8fafc]"
                >
                  Chọn hạng mục *
                </label>
                <select
                  id="nom-category"
                  required
                  disabled={!isNominationsOpen || categories.length === 0}
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="input-field mt-1.5"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      [{cat.groupName}] {cat.name}
                    </option>
                  ))}
                </select>
                {existsInCurrentCategory && (
                  <p className="mt-1.5 text-xs font-medium text-amber-300">
                    Đề cử này đã xuất hiện ở hạng mục đang chọn (bạn vẫn có
                    thể gửi thêm lý do nếu muốn ủng hộ).
                  </p>
                )}
              </div>

              <NomineeReusePicker
                options={reusableOptions}
                currentCategoryId={categoryId}
                selectedSource={reusedFrom}
                onSelect={applyReusableNominee}
                onClear={clearReusedNominee}
                disabled={!isNominationsOpen || categories.length === 0}
                title="Chọn lại đề cử từ hạng mục khác (đỡ nhập lại)"
                selectedHint="Thông tin đã được điền sẵn — bạn chỉ cần nhập lý do phù hợp cho hạng mục này."
              />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="nom-name"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Tên người / khoảnh khắc được đề cử *
                  </label>
                  <input
                    id="nom-name"
                    type="text"
                    required
                    disabled={!isNominationsOpen}
                    value={nomineeName}
                    onChange={(e) => setNomineeName(e.target.value)}
                    placeholder="VD: Nguyễn Minh Hải"
                    className="input-field mt-1.5"
                  />
                </div>

                <div>
                  <label
                    htmlFor="nom-subtitle"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Vai trò / Biệt danh (tùy chọn)
                  </label>
                  <input
                    id="nom-subtitle"
                    type="text"
                    disabled={!isNominationsOpen}
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="VD: Chiến thần Voice Chat"
                    className="input-field mt-1.5"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="nom-discord"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#38bdf8]"
                >
                  <AtSign className="h-3.5 w-3.5" strokeWidth={1.75} />
                  Discord Username của đề cử (tùy chọn)
                </label>
                <input
                  id="nom-discord"
                  type="text"
                  disabled={!isNominationsOpen}
                  value={discordUsername}
                  onChange={(e) => setDiscordUsername(e.target.value)}
                  placeholder="vd: @kozaki hoặc kozaki"
                  className="input-field mt-1.5"
                />
                {normalizedDiscord && (
                  <p className="mt-1.5 text-[11px] font-medium text-[#38bdf8]">
                    Chuẩn hóa: @{normalizedDiscord}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="nom-reason"
                  className="block text-xs font-medium text-[#f8fafc]"
                >
                  Lý do đề cử / Thành tích nổi bật *
                </label>
                <textarea
                  id="nom-reason"
                  rows={4}
                  required
                  disabled={!isNominationsOpen}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Vì sao bạn nghĩ đề cử này xứng đáng giành giải The Pool Award năm nay?"
                  className="input-field mt-1.5"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="nom-image"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Link ảnh minh họa (tùy chọn)
                  </label>
                  {imageUrl.startsWith("data:image/") ? (
                    <div className="mt-1.5 flex items-center justify-between gap-2 rounded-[4px] border border-white/[0.09] bg-[#0e1217] px-3 py-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <img
                          src={imageUrl}
                          alt={nomineeName || "Ảnh đề cử"}
                          className="h-9 w-9 shrink-0 rounded-[4px] object-cover ring-1 ring-white/[0.1]"
                        />
                        <span className="truncate text-xs text-[#a1adb8]">
                          Đang dùng ảnh từ đề cử đã chọn
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={!isNominationsOpen}
                        onClick={() => setImageUrl("")}
                        className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-white/[0.09] px-2 py-1 text-xs text-[#a1adb8] hover:border-white/[0.2] hover:text-[#f8fafc] disabled:opacity-50"
                      >
                        <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                        Xóa ảnh
                      </button>
                    </div>
                  ) : (
                    <input
                      id="nom-image"
                      type="url"
                      disabled={!isNominationsOpen}
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://..."
                      className="input-field mt-1.5"
                    />
                  )}
                </div>
                <div>
                  <label
                    htmlFor="nom-external"
                    className="block text-xs font-medium text-[#f8fafc]"
                  >
                    Link clip / tin nhắn dẫn chứng
                  </label>
                  <input
                    id="nom-external"
                    type="url"
                    disabled={!isNominationsOpen}
                    value={externalUrl}
                    onChange={(e) => setExternalUrl(e.target.value)}
                    placeholder="https://..."
                    className="input-field mt-1.5"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={
                  submitting || !isNominationsOpen || categories.length === 0
                }
                className="btn-primary min-h-[44px] w-full py-2.5"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
                ) : (
                  <Send className="h-4 w-4" strokeWidth={1.75} />
                )}
                {isNominationsOpen ? "Gửi đề cử" : "Cổng đề cử đã đóng"}
              </button>
            </form>
          </div>

          {/* My Submitted Nominations */}
          <div className="space-y-4 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#f8fafc]">
                Đề cử bạn đã gửi{" "}
                <span className="text-sm font-normal tabular-nums text-[#a1adb8]">
                  ({nominations.length})
                </span>
              </h3>
            </div>

            {nominations.length === 0 ? (
              <div className="surface-card p-6 text-center text-xs leading-relaxed text-[#a1adb8]">
                Bạn chưa gửi đề cử nào. Hãy điền biểu mẫu bên cạnh để đóng góp
                cho cộng đồng INTERPOOL.
              </div>
            ) : (
              <div className="space-y-3">
                {nominations.map((item) => (
                  <div
                    key={item.id}
                    className="surface-card p-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-medium text-[#38bdf8]">
                          {item.categoryName}
                        </p>
                        <h4 className="mt-0.5 text-sm font-semibold text-[#f8fafc]">
                          {item.nomineeName}
                        </h4>
                        {item.discordUsername && (
                          <p className="text-[11px] text-[#a1adb8]">
                            @{item.discordUsername}
                          </p>
                        )}
                      </div>

                      {item.status === "PENDING" && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-300">
                          <Clock className="h-3 w-3" strokeWidth={1.75} />
                          Chờ duyệt
                        </span>
                      )}
                      {item.status === "APPROVED" && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" strokeWidth={1.75} />
                          Đã duyệt
                        </span>
                      )}
                      {item.status === "MERGED" && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-[#38bdf8]/30 bg-[#0ea5e9]/10 px-2 py-0.5 text-[11px] font-medium text-[#38bdf8]">
                          <GitMerge className="h-3 w-3" strokeWidth={1.75} />
                          Đã gộp
                        </span>
                      )}
                      {item.status === "REJECTED" && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] font-medium text-rose-300">
                          <XCircle className="h-3 w-3" strokeWidth={1.75} />
                          Từ chối
                        </span>
                      )}
                    </div>

                    <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[#a1adb8]">
                      {item.reason}
                    </p>

                    {item.approvedNomineeName && (
                      <p className="mt-2 text-[11px] font-medium text-emerald-300">
                        Đề cử chính thức: {item.approvedNomineeName}
                      </p>
                    )}
                    {item.adminNote && (
                      <p className="mt-1 text-[11px] text-[#6e7b88]">
                        Ghi chú BTC: {item.adminNote}
                      </p>
                    )}

                    {isNominationsOpen && categories.length > 1 && (
                      <div className="mt-3 border-t border-white/[0.07] pt-2.5">
                        <button
                          type="button"
                          onClick={() => handleReuseFromMyNomination(item)}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38bdf8] transition-colors hover:text-[#7dd3fc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
                        >
                          <CopyPlus className="h-3.5 w-3.5" strokeWidth={1.75} />
                          Đề cử ở hạng mục khác
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
