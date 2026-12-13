"use client";

import { signIn } from "next-auth/react";
import { useState } from "react";
import { Loader2, ShieldAlert, Terminal } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";

interface LoginClientProps {
  callbackUrl: string;
  isDiscordConfigured: boolean;
  isDevAuthEnabled: boolean;
}

export function LoginClient({
  callbackUrl,
  isDiscordConfigured,
  isDevAuthEnabled,
}: LoginClientProps) {
  const [devUsername, setDevUsername] = useState("demo_voter");
  const [devRole, setDevRole] = useState<"VOTER" | "ADMIN">("VOTER");
  const [devInGuild, setDevInGuild] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDiscordLogin() {
    setLoading(true);
    setError(null);
    await signIn("discord", { callbackUrl });
  }

  async function handleDevLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const res = await signIn("dev-discord", {
      username: devUsername,
      role: devRole,
      inGuild: devInGuild ? "true" : "false",
      redirect: false,
      callbackUrl,
    });

    if (res?.error) {
      setError("Đăng nhập thử nghiệm thất bại.");
      setLoading(false);
      return;
    }

    window.location.href = res?.url || callbackUrl;
  }

  return (
    <div className="surface-panel w-full max-w-md space-y-6 p-6 sm:p-8">
      <div className="text-center">
        <div className="mx-auto flex justify-center">
          <BrandLogo size="md" />
        </div>
        <h1 className="font-display mt-4 text-2xl font-bold tracking-tight text-[#f8fafc]">
          Đăng nhập The Pool Award
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-[#a1adb8]">
          Xác thực bằng tài khoản Discord cộng đồng{" "}
          <span className="font-semibold text-[#f8fafc]">INTERPOOL</span> để tham
          gia bình chọn công bằng.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[4px] border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-200"
        >
          {error}
        </div>
      )}

      {isDiscordConfigured ? (
        <button
          type="button"
          disabled={loading}
          onClick={handleDiscordLogin}
          className="flex min-h-[44px] w-full items-center justify-center gap-3 rounded-[4px] bg-[#5865F2] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#4752C4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865F2] active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.75} />
          ) : (
            <svg className="h-4 w-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994.021-.041.001-.09-.041-.106a13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.028z" />
            </svg>
          )}
          Tiếp tục với Discord
        </button>
      ) : (
        <div className="rounded-[4px] border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-200">
          <div className="flex items-center gap-2 font-semibold text-amber-300">
            <ShieldAlert className="h-4 w-4" strokeWidth={1.75} />
            Chưa cấu hình Discord OAuth Keys
          </div>
          <p className="mt-1">
            Vui lòng thêm{" "}
            <code className="rounded bg-black/40 px-1">
              AUTH_DISCORD_ID
            </code>{" "}
            và{" "}
            <code className="rounded bg-black/40 px-1">
              AUTH_DISCORD_SECRET
            </code>{" "}
            trong biến môi trường để bật nút đăng nhập Discord chính thức.
          </p>
        </div>
      )}

      {isDevAuthEnabled && (
        <form
          onSubmit={handleDevLogin}
          className="space-y-4 rounded-[6px] border border-white/[0.09] bg-[#0e1217] p-4"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-[#38bdf8]">
            <Terminal className="h-4 w-4" strokeWidth={1.75} />
            Chế độ thử nghiệm Local (Dev Only)
          </div>
          <p className="text-xs leading-relaxed text-[#a1adb8]">
            Dùng để kiểm thử nhanh ở local (nhập{" "}
            <code className="text-[#f8fafc]">demo_voter</code> để test
            chặn tự bình chọn ở hạng mục MVP).
          </p>

          <div>
            <label
              htmlFor="dev-discord-username"
              className="block text-xs font-medium text-[#f8fafc]"
            >
              Discord Username giả lập
            </label>
            <input
              id="dev-discord-username"
              type="text"
              required
              value={devUsername}
              onChange={(e) => setDevUsername(e.target.value)}
              placeholder="vd: demo_voter"
              className="input-field mt-1.5"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-[#f8fafc]">
              Vai trò
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDevRole("VOTER")}
                className={`min-h-[40px] rounded-[4px] border px-3 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] active:scale-[0.97] ${
                  devRole === "VOTER"
                    ? "border-[#38bdf8] bg-[#0ea5e9]/15 text-[#38bdf8]"
                    : "border-white/[0.09] bg-[#11161b] text-[#a1adb8] hover:border-white/[0.2] hover:text-[#f8fafc]"
                }`}
              >
                Thành viên (Voter)
              </button>

              <button
                type="button"
                onClick={() => setDevRole("ADMIN")}
                className={`min-h-[40px] rounded-[4px] border px-3 py-2 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0ea5e9] active:scale-[0.97] ${
                  devRole === "ADMIN"
                    ? "border-[#38bdf8] bg-[#0ea5e9]/15 text-[#38bdf8]"
                    : "border-white/[0.09] bg-[#11161b] text-[#a1adb8] hover:border-white/[0.2] hover:text-[#f8fafc]"
                }`}
              >
                Quản trị viên (Admin)
              </button>
            </div>
          </div>

          <label className="flex min-h-[40px] cursor-pointer items-center gap-2.5 rounded-[4px] border border-white/[0.09] bg-[#11161b] px-3 py-2 text-xs text-[#a1adb8]">
            <input
              type="checkbox"
              checked={devInGuild}
              onChange={(e) => setDevInGuild(e.target.checked)}
              className="h-4 w-4 accent-[#0ea5e9]"
            />
            <span>Đã tham gia server INTERPOOL</span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="btn-primary min-h-[44px] w-full"
          >
            {loading ? "Đang đăng nhập..." : "Đăng nhập Dev Demo"}
          </button>
        </form>
      )}
    </div>
  );
}
