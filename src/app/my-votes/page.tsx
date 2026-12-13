import Link from "next/link";
import { ArrowRight, CheckCircle2, Clock, LogIn, Vote } from "lucide-react";
import { auth } from "@/auth";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import {
  getEventSettings,
  getPublicCategoriesWithNominees,
} from "@/lib/awards";

export const dynamic = "force-dynamic";

export default async function MyVotesPage() {
  const [session, settings] = await Promise.all([auth(), getEventSettings()]);
  const categories = await getPublicCategoriesWithNominees(
    session?.user?.id,
    Boolean(settings.showWinners)
  );

  const votedCategories = categories.filter((c) => Boolean(c.votedNomineeId));

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 border-b border-white/[0.09] pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-[#38bdf8]">
              Tổng kết cá nhân
            </p>
            <h1 className="font-display mt-1.5 text-3xl font-bold tracking-tight text-[#f8fafc]">
              Phiếu bình chọn của tôi
            </h1>
            {session?.user && (
              <p className="mt-1.5 text-sm text-[#a1adb8]">
                Tài khoản Discord:{" "}
                <span className="font-medium text-[#f8fafc]">
                  @{session.user.discordUsername}
                </span>
              </p>
            )}
          </div>

          {session?.user && (
            <div className="rounded-[4px] border border-white/[0.1] bg-[#11161b] px-3.5 py-2 text-xs font-medium tabular-nums text-[#f8fafc]">
              Đã bình chọn {votedCategories.length} / {categories.length} hạng mục
            </div>
          )}
        </div>

        {!session?.user ? (
          <div className="surface-panel mt-10 p-10 text-center">
            <Vote className="mx-auto h-10 w-10 text-[#38bdf8]" strokeWidth={1.75} />
            <h2 className="font-display mt-4 text-xl font-bold text-[#f8fafc]">
              Bạn chưa đăng nhập
            </h2>
            <p className="mx-auto mt-2 max-w-prose text-sm text-[#a1adb8]">
              Hãy đăng nhập bằng tài khoản Discord để xem lại các đề cử bạn đã
              bình chọn trong The Pool Award.
            </p>
            <Link
              href="/login?callbackUrl=/my-votes"
              className="btn-primary mt-6 min-h-[44px] px-5 py-2.5"
            >
              <LogIn className="h-4 w-4" strokeWidth={1.75} />
              Đăng nhập Discord
            </Link>
          </div>
        ) : (
          <div className="mt-8 space-y-3">
            {categories.map((cat, idx) => {
              const chosen = cat.nominees.find(
                (n) => n.id === cat.votedNomineeId
              );
              return (
                <div
                  key={cat.id}
                  className="surface-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#a1adb8]">
                      <span className="tabular-nums text-[#6e7b88]">
                        #{String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="text-[#6e7b88]">·</span>
                      <span className="text-[#38bdf8]">{cat.groupName}</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#f8fafc]">
                      {cat.name}
                    </h3>

                    {chosen ? (
                      <div className="mt-1.5 inline-flex items-center gap-2 rounded-[4px] border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-200">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" strokeWidth={1.75} />
                        Đã bình chọn: {chosen.name}
                      </div>
                    ) : (
                      <div className="mt-1.5 inline-flex items-center gap-2 rounded-[4px] border border-white/[0.09] bg-[#182028] px-2.5 py-1 text-xs font-medium text-[#a1adb8]">
                        <Clock className="h-3.5 w-3.5 text-[#6e7b88]" strokeWidth={1.75} />
                        Chưa bình chọn
                      </div>
                    )}
                  </div>

                  <Link
                    href={`/vote/${cat.slug}`}
                    className="btn-secondary min-h-[44px] shrink-0 text-xs"
                  >
                    {chosen ? "Xem / Đổi lựa chọn" : "Bình chọn ngay"}
                    <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
                  </Link>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
