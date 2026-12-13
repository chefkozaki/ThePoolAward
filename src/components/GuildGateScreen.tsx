"use client";

import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldAlert,
  UserPlus,
} from "lucide-react";

interface GuildGateScreenProps {
  guildName: string;
  inviteUrl: string | null;
  discordUsername: string;
  needsReauthInitially: boolean;
}

export function GuildGateScreen({
  guildName,
  inviteUrl,
  discordUsername,
  needsReauthInitially,
}: GuildGateScreenProps) {
  const router = useRouter();
  const [checking, setChecking] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(needsReauthInitially);
  const [feedback, setFeedback] = useState<{
    type: "info" | "error" | "success";
    message: string;
  } | null>(null);

  async function handleRecheck() {
    setChecking(true);
    setFeedback(null);

    try {
      const res = await fetch("/api/auth/verify-guild", {
        method: "POST",
      });
      const data = await res.json();

      if (data.isMember) {
        setFeedback({
          type: "success",
          message: `Đã xác nhận bạn là thành viên server ${guildName}. Đang mở trang bình chọn...`,
        });
        router.refresh();
        return;
      }

      if (data.needsReauth) {
        setNeedsReauth(true);
        setFeedback({
          type: "info",
          message:
            data.error ||
            "Phiên đăng nhập chưa có quyền kiểm tra server. Vui lòng nhấn Đăng nhập lại với Discord.",
        });
        return;
      }

      setFeedback({
        type: "error",
        message:
          data.error ||
          `Hệ thống vẫn chưa thấy tài khoản @${discordUsername} trong server ${guildName}. Hãy đảm bảo bạn đã bấm tham gia server trên Discord rồi thử lại.`,
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Lỗi kết nối khi kiểm tra lại. Vui lòng thử lại.",
      });
    } finally {
      setChecking(false);
    }
  }

  async function handleReauthDiscord() {
    await signIn("discord", {
      callbackUrl: window.location.pathname,
    });
  }

  return (
    <div className="surface-panel mx-auto my-8 max-w-2xl p-6 text-center sm:p-10">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[6px] border border-white/[0.1] bg-[#182028]">
        <ShieldAlert className="h-6 w-6 text-[#38bdf8]" strokeWidth={1.75} />
      </div>

      <p className="mt-5 text-xs font-medium text-[#38bdf8]">
        Xác minh thành viên cộng đồng
      </p>
      <h2 className="font-display mt-1.5 text-2xl font-bold tracking-tight text-[#f8fafc] sm:text-3xl">
        Bạn chưa tham gia server {guildName}
      </h2>
      <p className="mx-auto mt-3 max-w-prose text-sm leading-relaxed text-[#a1adb8]">
        Tài khoản Discord{" "}
        <span className="font-medium text-[#f8fafc]">
          @{discordUsername}
        </span>{" "}
        hiện chưa có mặt trong máy chủ Discord{" "}
        <span className="font-semibold text-[#f8fafc]">{guildName}</span>. Chỉ
        thành viên chính thức của server mới có quyền gửi phiếu bình chọn cho{" "}
        <span className="font-medium text-[#f8fafc]">The Pool Award</span>.
      </p>

      {needsReauth && (
        <div className="mx-auto mt-5 max-w-prose rounded-[6px] border border-amber-500/30 bg-amber-500/10 p-4 text-left text-xs leading-relaxed text-amber-200">
          Phiên đăng nhập Discord trước đây chưa cấp quyền xem danh sách server (
          <code className="rounded bg-black/40 px-1">guilds</code>).
          Nếu bạn đã ở trong server sẵn rồi, hãy bấm{" "}
          <strong>&quot;Đăng nhập lại với Discord&quot;</strong> bên dưới để
          cập nhật quyền.
        </div>
      )}

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`mx-auto mt-5 flex max-w-prose items-start gap-2.5 rounded-[6px] border px-4 py-3 text-left text-xs font-medium ${
            feedback.type === "success"
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-200"
              : feedback.type === "info"
                ? "border-amber-500/35 bg-amber-500/10 text-amber-200"
                : "border-rose-500/35 bg-rose-500/10 text-rose-200"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" strokeWidth={1.75} />
          ) : (
            <AlertCircle
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                feedback.type === "info" ? "text-amber-400" : "text-rose-400"
              }`}
              strokeWidth={1.75}
            />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        {inviteUrl ? (
          <a
            href={inviteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[4px] bg-[#5865F2] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#4752C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865F2] active:scale-[0.97] sm:w-auto"
          >
            <UserPlus className="h-4 w-4" strokeWidth={1.75} />
            Tham gia Server {guildName}
            <ExternalLink className="h-4 w-4" strokeWidth={1.75} />
          </a>
        ) : (
          <div className="rounded-[4px] border border-white/[0.09] bg-[#182028] px-4 py-2.5 text-xs text-[#6e7b88]">
            Ban Tổ Chức chưa cấu hình link Invite Discord.
          </div>
        )}

        <button
          type="button"
          disabled={checking}
          onClick={handleRecheck}
          className="btn-primary min-h-[44px] w-full px-5 py-2.5 sm:w-auto"
        >
          {checking ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
          ) : (
            <RefreshCw className="h-4 w-4" strokeWidth={1.75} />
          )}
          Tôi đã tham gia — Kiểm tra lại
        </button>
      </div>

      <div className="mt-6 border-t border-white/[0.09] pt-5">
        <button
          type="button"
          onClick={handleReauthDiscord}
          className="rounded-[4px] text-xs font-medium text-[#38bdf8] underline-offset-4 transition-colors duration-150 hover:text-[#7dd3fc] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9]"
        >
          Đăng nhập lại / Đổi tài khoản Discord khác
        </button>
      </div>
    </div>
  );
}
