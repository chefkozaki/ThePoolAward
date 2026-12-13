"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Save, ShieldCheck, Sparkles } from "lucide-react";
import { toDatetimeLocalValue } from "@/lib/utils";

export function AdminSettingsClient() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);

  const [title, setTitle] = useState("THE POOL AWARD");
  const [subtitle, setSubtitle] = useState("");
  const [year, setYear] = useState(2026);
  const [heroDescription, setHeroDescription] = useState("");
  const [votingStartLocal, setVotingStartLocal] = useState("");
  const [votingEndLocal, setVotingEndLocal] = useState("");
  const [allowVoteChange, setAllowVoteChange] = useState(true);
  const [showWinners, setShowWinners] = useState(false);
  const [nominationsOpen, setNominationsOpen] = useState(true);
  const [nominationsEndLocal, setNominationsEndLocal] = useState("");
  const [rulesMarkdown, setRulesMarkdown] = useState("");
  const [requiredGuildId, setRequiredGuildId] = useState("");
  const [requiredGuildName, setRequiredGuildName] = useState("INTERPOOL");
  const [discordInviteUrl, setDiscordInviteUrl] = useState("");

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((res) => res.json())
      .then((json) => {
        if (json.settings) {
          const s = json.settings;
          setTitle(s.title);
          setSubtitle(s.subtitle);
          setYear(s.year);
          setHeroDescription(s.heroDescription);
          setVotingStartLocal(toDatetimeLocalValue(s.votingStartAt));
          setVotingEndLocal(toDatetimeLocalValue(s.votingEndAt));
          setAllowVoteChange(Boolean(s.allowVoteChange));
          setShowWinners(Boolean(s.showWinners));
          setNominationsOpen(
            s.nominationsOpen !== undefined ? Boolean(s.nominationsOpen) : true
          );
          setNominationsEndLocal(toDatetimeLocalValue(s.nominationsEndAt));
          setRulesMarkdown(s.rulesMarkdown);
          setRequiredGuildId(s.requiredGuildId ?? "");
          setRequiredGuildName(s.requiredGuildName ?? "INTERPOOL");
          setDiscordInviteUrl(s.discordInviteUrl ?? "");
        }
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedToast(false);

    try {
      const payload = {
        title,
        subtitle,
        year: Number(year),
        heroDescription,
        votingStartAt: votingStartLocal
          ? new Date(votingStartLocal).getTime()
          : null,
        votingEndAt: votingEndLocal ? new Date(votingEndLocal).getTime() : null,
        allowVoteChange,
        showWinners,
        nominationsOpen,
        nominationsEndAt: nominationsEndLocal
          ? new Date(nominationsEndLocal).getTime()
          : null,
        rulesMarkdown,
        requiredGuildId: requiredGuildId.trim() || null,
        requiredGuildName: requiredGuildName.trim() || "INTERPOOL",
        discordInviteUrl: discordInviteUrl.trim() || null,
      };

      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Không thể lưu cài đặt.");
        return;
      }

      setSavedToast(true);
    } catch {
      setError("Lỗi kết nối khi lưu cài đặt.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-[#38bdf8]" strokeWidth={1.75} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-[#38bdf8]">
          Cấu hình sự kiện
        </p>
        <h1 className="font-display mt-1 text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
          Cài đặt giải thưởng
        </h1>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[6px] border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200"
        >
          {error}
        </div>
      )}

      {savedToast && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-2 rounded-[6px] border border-emerald-500/35 bg-emerald-500/10 px-4 py-3 text-xs font-medium text-emerald-100"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" strokeWidth={1.75} />
          Đã lưu cài đặt giải thưởng thành công.
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="surface-panel space-y-6 p-6"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label
              htmlFor="set-title"
              className="block text-xs font-medium text-[#f8fafc]"
            >
              Tên giải thưởng *
            </label>
            <input
              id="set-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="input-field mt-1.5"
            />
          </div>

          <div>
            <label
              htmlFor="set-year"
              className="block text-xs font-medium text-[#f8fafc]"
            >
              Năm tổ chức *
            </label>
            <input
              id="set-year"
              type="number"
              required
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="input-field mt-1.5 tabular-nums"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="set-subtitle"
            className="block text-xs font-medium text-[#f8fafc]"
          >
            Tiêu đề phụ *
          </label>
          <input
            id="set-subtitle"
            type="text"
            required
            value={subtitle}
            onChange={(e) => setSubtitle(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

        <div>
          <label
            htmlFor="set-hero"
            className="block text-xs font-medium text-[#f8fafc]"
          >
            Mô tả Hero Banner *
          </label>
          <textarea
            id="set-hero"
            rows={3}
            required
            value={heroDescription}
            onChange={(e) => setHeroDescription(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="set-start"
              className="block text-xs font-medium text-[#f8fafc]"
            >
              Thời gian mở cổng bình chọn
            </label>
            <input
              id="set-start"
              type="datetime-local"
              value={votingStartLocal}
              onChange={(e) => setVotingStartLocal(e.target.value)}
              className="input-field mt-1.5 tabular-nums"
            />
          </div>

          <div>
            <label
              htmlFor="set-end"
              className="block text-xs font-medium text-[#f8fafc]"
            >
              Thời gian đóng cổng bình chọn
            </label>
            <input
              id="set-end"
              type="datetime-local"
              value={votingEndLocal}
              onChange={(e) => setVotingEndLocal(e.target.value)}
              className="input-field mt-1.5 tabular-nums"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-[6px] border border-white/[0.09] bg-[#0e1217] p-4">
            <div>
              <p className="text-sm font-semibold text-[#f8fafc]">
                Cho phép đổi phiếu bầu
              </p>
              <p className="text-xs text-[#a1adb8]">
                Người dùng có thể thay đổi lựa chọn khi cổng còn mở.
              </p>
            </div>
            <input
              type="checkbox"
              checked={allowVoteChange}
              onChange={(e) => setAllowVoteChange(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[#0ea5e9]"
            />
          </label>

          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-[6px] border border-white/[0.09] bg-[#0e1217] p-4">
            <div>
              <p className="text-sm font-semibold text-[#f8fafc]">
                Công bố người thắng cuộc
              </p>
              <p className="text-xs text-[#a1adb8]">
                Hiển thị vinh danh Winners trên trang chủ và trang hạng mục.
              </p>
            </div>
            <input
              type="checkbox"
              checked={showWinners}
              onChange={(e) => setShowWinners(e.target.checked)}
              className="h-4 w-4 shrink-0 accent-[#0ea5e9]"
            />
          </label>
        </div>

        {/* Community Nominations Portal Config */}
        <div className="space-y-4 border-t border-white/[0.09] pt-6">
          <div className="flex items-center gap-2.5">
            <Sparkles className="h-4 w-4 text-[#38bdf8]" strokeWidth={1.75} />
            <div>
              <h2 className="text-sm font-semibold text-[#f8fafc]">
                Cổng đề cử từ cộng đồng (/nominate)
              </h2>
              <p className="text-xs text-[#a1adb8]">
                Cho phép thành viên gửi đề cử kèm lý do &amp; @Discord trước hoặc
                song song vòng bình chọn.
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-[6px] border border-white/[0.09] bg-[#0e1217] p-4">
              <div>
                <p className="text-sm font-semibold text-[#f8fafc]">
                  Mở cổng nhận đề cử
                </p>
                <p className="text-xs text-[#a1adb8]">
                  Bật để thành viên có thể gửi đề cử mới.
                </p>
              </div>
              <input
                type="checkbox"
                checked={nominationsOpen}
                onChange={(e) => setNominationsOpen(e.target.checked)}
                className="h-4 w-4 shrink-0 accent-[#0ea5e9]"
              />
            </label>

            <div>
              <label
                htmlFor="set-nom-end"
                className="block text-xs font-medium text-[#f8fafc]"
              >
                Hạn chót nhận đề cử (tùy chọn)
              </label>
              <input
                id="set-nom-end"
                type="datetime-local"
                value={nominationsEndLocal}
                onChange={(e) => setNominationsEndLocal(e.target.value)}
                className="input-field mt-1.5 tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Discord Server Membership Gate */}
        <div className="space-y-4 border-t border-white/[0.09] pt-6">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4 w-4 text-[#38bdf8]" strokeWidth={1.75} />
            <div>
              <h2 className="text-sm font-semibold text-[#f8fafc]">
                Giới hạn thành viên Server Discord
              </h2>
              <p className="text-xs text-[#a1adb8]">
                Nhập Server ID nếu chỉ muốn cho phép thành viên đang ở trong
                server Discord được bình chọn (để trống để tắt kiểm tra).
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="set-guild-id"
                className="block text-xs font-medium text-[#f8fafc]"
              >
                Discord Server ID (Guild ID)
              </label>
              <input
                id="set-guild-id"
                type="text"
                value={requiredGuildId}
                onChange={(e) => setRequiredGuildId(e.target.value)}
                placeholder="VD: 123456789012345678"
                className="input-field mt-1.5"
              />
              <p className="mt-1.5 text-[11px] text-[#6e7b88]">
                Bật Developer Mode trong Discord → chuột phải vào tên server →
                Copy Server ID.
              </p>
            </div>

            <div>
              <label
                htmlFor="set-guild-name"
                className="block text-xs font-medium text-[#f8fafc]"
              >
                Tên Server hiển thị
              </label>
              <input
                id="set-guild-name"
                type="text"
                value={requiredGuildName}
                onChange={(e) => setRequiredGuildName(e.target.value)}
                placeholder="INTERPOOL"
                className="input-field mt-1.5"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="set-invite-url"
              className="block text-xs font-medium text-[#f8fafc]"
            >
              Link mời vào Server (Discord Invite URL)
            </label>
            <input
              id="set-invite-url"
              type="url"
              value={discordInviteUrl}
              onChange={(e) => setDiscordInviteUrl(e.target.value)}
              placeholder="https://discord.gg/..."
              className="input-field mt-1.5"
            />
          </div>
        </div>

        <div className="border-t border-white/[0.09] pt-6">
          <label
            htmlFor="set-rules"
            className="block text-xs font-medium text-[#f8fafc]"
          >
            Nội dung thể lệ bình chọn *
          </label>
          <textarea
            id="set-rules"
            rows={5}
            required
            value={rulesMarkdown}
            onChange={(e) => setRulesMarkdown(e.target.value)}
            className="input-field mt-1.5"
          />
        </div>

        <div className="flex justify-end border-t border-white/[0.09] pt-4">
          <button
            type="submit"
            disabled={saving}
            className="btn-primary min-h-[44px] px-6"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
            ) : (
              <Save className="h-4 w-4" strokeWidth={1.75} />
            )}
            Lưu cài đặt
          </button>
        </div>
      </form>
    </div>
  );
}
