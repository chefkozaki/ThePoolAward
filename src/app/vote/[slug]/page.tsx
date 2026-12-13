import { notFound } from "next/navigation";
import { auth } from "@/auth";
import { CategoryVotingClient } from "@/components/CategoryVotingClient";
import { Footer } from "@/components/Footer";
import { GuildGateScreen } from "@/components/GuildGateScreen";
import { Navbar } from "@/components/Navbar";
import {
  getEventSettings,
  getPublicCategoriesWithNominees,
  getUserGuildAccess,
  getVotingWindowStatus,
} from "@/lib/awards";

export const dynamic = "force-dynamic";

export default async function CategoryVotingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [session, settings] = await Promise.all([auth(), getEventSettings()]);
  const showWinners = Boolean(settings.showWinners);
  const [categories, guildAccess] = await Promise.all([
    getPublicCategoriesWithNominees(session?.user?.id, showWinners),
    getUserGuildAccess(session?.user?.id, settings),
  ]);

  const index = categories.findIndex((c) => c.slug === slug);
  if (index === -1) {
    notFound();
  }

  const category = categories[index];
  const prevSlug = index > 0 ? categories[index - 1].slug : null;
  const nextSlug =
    index < categories.length - 1 ? categories[index + 1].slug : null;
  const votingStatus = getVotingWindowStatus(settings);
  const isBlockedByGuild =
    Boolean(session?.user) && guildAccess.required && !guildAccess.isMember;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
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
          <CategoryVotingClient
            category={category}
            categoryIndex={index}
            totalCategories={categories.length}
            prevSlug={prevSlug}
            nextSlug={nextSlug}
            userDiscordUsername={session?.user?.discordUsername ?? null}
            isAuthenticated={Boolean(session?.user)}
            votingStatus={votingStatus}
            allowVoteChange={Boolean(settings.allowVoteChange)}
            showWinners={showWinners}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
