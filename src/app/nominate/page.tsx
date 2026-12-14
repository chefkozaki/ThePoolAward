import { desc, eq } from "drizzle-orm";
import { auth } from "@/auth";
import { Footer } from "@/components/Footer";
import { GuildGateScreen } from "@/components/GuildGateScreen";
import { Navbar } from "@/components/Navbar";
import {
  NominateClient,
  type MyNominationItem,
} from "@/components/NominateClient";
import type { ReusableNomineeOption } from "@/components/NomineeReusePicker";
import { db } from "@/db";
import { ensureSchema } from "@/db/ensure-schema";
import { categories, communityNominations, nominees } from "@/db/schema";
import {
  getEventSettings,
  getPublicCategoriesWithNominees,
  getUserGuildAccess,
} from "@/lib/awards";

export const dynamic = "force-dynamic";

export default async function NominatePage() {
  const [session, settings] = await Promise.all([auth(), getEventSettings()]);
  const [publicCategories, guildAccess] = await Promise.all([
    getPublicCategoriesWithNominees(session?.user?.id, false),
    getUserGuildAccess(session?.user?.id, settings),
  ]);

  const isBlockedByGuild =
    Boolean(session?.user) && guildAccess.required && !guildAccess.isMember;

  let myNominations: MyNominationItem[] = [];
  if (session?.user?.id && !isBlockedByGuild) {
    await ensureSchema();
    const [rows, catRows, nomRows] = await Promise.all([
      db
        .select()
        .from(communityNominations)
        .where(eq(communityNominations.submittedByUserId, session.user.id))
        .orderBy(desc(communityNominations.createdAt)),
      db
        .select({
          id: categories.id,
          name: categories.name,
          slug: categories.slug,
        })
        .from(categories),
      db.select({ id: nominees.id, name: nominees.name }).from(nominees),
    ]);

    const catMap = new Map(catRows.map((c) => [c.id, c]));
    const nomMap = new Map(nomRows.map((n) => [n.id, n.name]));
    myNominations = rows.map((r) => ({
      id: r.id,
      categoryId: r.categoryId,
      categoryName: catMap.get(r.categoryId)?.name ?? "Hạng mục",
      categorySlug: catMap.get(r.categoryId)?.slug ?? null,
      nomineeName: r.nomineeName,
      subtitle: r.subtitle,
      reason: r.reason,
      discordUsername: r.discordUsername,
      imageUrl: r.imageUrl,
      externalUrl: r.externalUrl,
      status: r.status,
      approvedNomineeName: r.approvedNomineeId
        ? nomMap.get(r.approvedNomineeId) ?? null
        : null,
      adminNote: r.adminNote,
      createdAt: r.createdAt,
    }));
  }

  const isNominationsOpen =
    Boolean(settings.nominationsOpen) &&
    (!settings.nominationsEndAt || Date.now() <= settings.nominationsEndAt);

  const existingNominees: ReusableNomineeOption[] = publicCategories.flatMap(
    (cat) =>
      cat.nominees.map((nom) => ({
        id: nom.id,
        categoryId: cat.id,
        categoryName: cat.name,
        name: nom.name,
        subtitle: nom.subtitle,
        discordUsername: nom.discordUsername,
        imageUrl: nom.imageUrl,
        externalUrl: nom.externalUrl,
      }))
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-8">
          <p className="text-xs font-medium text-[#38bdf8]">
            {settings.title} · {settings.year}
          </p>
          <h1 className="font-display mt-1.5 text-3xl font-bold tracking-tight text-[#f8fafc] sm:text-4xl">
            Cổng đề cử từ cộng đồng
          </h1>
          <p className="mt-2 max-w-prose text-sm leading-relaxed text-[#a1adb8]">
            Đề xuất thành viên hoặc khoảnh khắc ấn tượng nhất của cộng đồng
            INTERPOOL để Ban Tổ Chức đưa vào vòng bình chọn chính thức.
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
          <NominateClient
            categories={publicCategories.map((c) => ({
              id: c.id,
              name: c.name,
              slug: c.slug,
              groupName: c.groupName,
            }))}
            existingNominees={existingNominees}
            initialNominations={myNominations}
            isAuthenticated={Boolean(session?.user)}
            isNominationsOpen={isNominationsOpen}
            nominationsEndAt={settings.nominationsEndAt}
          />
        )}
      </main>

      <Footer />
    </div>
  );
}
