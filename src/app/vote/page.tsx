import { auth } from "@/auth";
import { CategoriesHubClient } from "@/components/CategoriesHubClient";
import { Footer } from "@/components/Footer";
import { GuildGateScreen } from "@/components/GuildGateScreen";
import { Navbar } from "@/components/Navbar";
import {
  getEventSettings,
  getPublicCategoriesWithNominees,
  getUserGuildAccess,
} from "@/lib/awards";

export const dynamic = "force-dynamic";

export default async function VoteHubPage() {
  const [session, settings] = await Promise.all([auth(), getEventSettings()]);
  const [categories, guildAccess] = await Promise.all([
    getPublicCategoriesWithNominees(
      session?.user?.id,
      Boolean(settings.showWinners)
    ),
    getUserGuildAccess(session?.user?.id, settings),
  ]);

  const isBlockedByGuild =
    Boolean(session?.user) && guildAccess.required && !guildAccess.isMember;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-medium text-[#38bdf8]">
            {settings.title} · {settings.year}
          </p>
          <h1 className="font-display mt-1.5 text-3xl font-bold tracking-tight text-[#f8fafc] sm:text-4xl">
            Tất cả hạng mục bình chọn
          </h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#a1adb8]">
            Chọn một hạng mục bên dưới để xem danh sách đề cử và gửi lá phiếu
            của bạn cho cộng đồng INTERPOOL.
          </p>
        </div>

        {isBlockedByGuild && session?.user ? (
          <GuildGateScreen
            guildName={guildAccess.requiredGuildName}
            inviteUrl={guildAccess.discordInviteUrl}
            discordUsername={session.user.discordUsername}
            needsReauthInitially={
              !guildAccess.hasGuildData && !guildAccess.hasAccessToken
            }
          />
        ) : (
          <CategoriesHubClient
            categories={categories}
            showWinners={Boolean(settings.showWinners)}
            isAuthenticated={Boolean(session?.user)}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
