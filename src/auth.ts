import NextAuth, { type DefaultSession } from "next-auth";
import Discord from "next-auth/providers/discord";
import Credentials from "next-auth/providers/credentials";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import { db } from "@/db";
import { eventSettings, users } from "@/db/schema";
import { ensureSchema } from "@/db/ensure-schema";
import {
  buildDiscordAvatarUrl,
  fetchDiscordUserGuildIds,
  getEffectiveGuildConfig,
  isAdminDiscordUser,
  normalizeDiscordUsername,
} from "@/lib/discord";

export type AppRole = "VOTER" | "ADMIN";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      discordUsername: string;
      discordDisplayName: string;
      avatarUrl: string | null;
      role: AppRole;
    } & DefaultSession["user"];
  }
}

export const isDevAuthEnabled =
  process.env.ENABLE_DEV_AUTH === "true" &&
  process.env.NODE_ENV !== "production";

export const isDiscordConfigured = Boolean(
  process.env.AUTH_DISCORD_ID && process.env.AUTH_DISCORD_SECRET
);

const providers = [];

if (isDiscordConfigured) {
  providers.push(
    Discord({
      clientId: process.env.AUTH_DISCORD_ID!,
      clientSecret: process.env.AUTH_DISCORD_SECRET!,
      issuer: "https://discord.com",
      authorization: {
        url: "https://discord.com/api/oauth2/authorize",
        params: {
          scope: "identify guilds",
        },
      },
    })
  );
}

if (isDevAuthEnabled) {
  providers.push(
    Credentials({
      id: "dev-discord",
      name: "Dev Discord Demo",
      credentials: {
        username: { label: "Discord Username", type: "text" },
        role: { label: "Role", type: "text" },
        inGuild: { label: "In Guild", type: "text" },
      },
      async authorize(credentials) {
        const rawUsername =
          typeof credentials?.username === "string"
            ? credentials.username
            : "demo_voter";
        const normalized =
          normalizeDiscordUsername(rawUsername) || "demo_voter";
        const requestedRole: AppRole =
          credentials?.role === "ADMIN" ? "ADMIN" : "VOTER";
        const inGuild = credentials?.inGuild !== "false";

        await ensureSchema();
        const now = Date.now();
        const devDiscordId = `dev_${normalized}`;

        const [existing, settingsRows] = await Promise.all([
          db
            .select()
            .from(users)
            .where(eq(users.discordId, devDiscordId))
            .limit(1),
          db
            .select()
            .from(eventSettings)
            .where(eq(eventSettings.id, 1))
            .limit(1),
        ]);

        const guildConfig = getEffectiveGuildConfig(settingsRows[0] ?? {});
        const simulatedGuildIds = inGuild
          ? JSON.stringify([
              guildConfig.requiredGuildId || "dev-interpool-guild",
            ])
          : JSON.stringify([]);

        const effectiveRole: AppRole =
          requestedRole === "ADMIN" || isAdminDiscordUser(normalized, null)
            ? "ADMIN"
            : "VOTER";

        let userId: string;
        if (existing.length > 0) {
          userId = existing[0].id;
          await db
            .update(users)
            .set({
              discordUsername: normalized,
              discordDisplayName: rawUsername.replace(/^@/, "") || normalized,
              discordGuildIds: simulatedGuildIds,
              guildCheckedAt: now,
              role: effectiveRole,
              updatedAt: now,
            })
            .where(eq(users.id, userId));
        } else {
          userId = crypto.randomUUID();
          await db.insert(users).values({
            id: userId,
            discordId: devDiscordId,
            discordUsername: normalized,
            discordDisplayName: rawUsername.replace(/^@/, "") || normalized,
            avatarUrl: null,
            discordAccessToken: null,
            discordGuildIds: simulatedGuildIds,
            guildCheckedAt: now,
            role: effectiveRole,
            createdAt: now,
            updatedAt: now,
          });
        }

        return {
          id: userId,
          name: rawUsername.replace(/^@/, "") || normalized,
          email: `${normalized}@dev.interpool.local`,
          image: null,
          discordUsername: normalized,
          discordDisplayName: rawUsername.replace(/^@/, "") || normalized,
          avatarUrl: null,
          role: effectiveRole,
        };
      },
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers,
  callbacks: {
    async jwt({ token, account, profile, user }) {
      if (account?.provider === "discord" && profile) {
        await ensureSchema();
        const discordProfile = profile as {
          id?: string;
          username?: string;
          global_name?: string | null;
          avatar?: string | null;
        };

        const discordId = String(discordProfile.id || account.providerAccountId);
        const normalizedUsername =
          normalizeDiscordUsername(discordProfile.username) ||
          `discord_${discordId}`;
        const displayName =
          discordProfile.global_name ||
          discordProfile.username ||
          normalizedUsername;
        const avatarUrl = buildDiscordAvatarUrl(
          discordId,
          discordProfile.avatar ?? null
        );
        const now = Date.now();
        const accessToken =
          typeof account.access_token === "string"
            ? account.access_token
            : null;
        const guildsRes = accessToken
          ? await fetchDiscordUserGuildIds(accessToken)
          : null;
        const fetchedGuildIdsJson =
          guildsRes && guildsRes.ok ? JSON.stringify(guildsRes.guildIds) : null;

        const existing = await db
          .select()
          .from(users)
          .where(eq(users.discordId, discordId))
          .limit(1);

        const isEnvAdmin = isAdminDiscordUser(normalizedUsername, discordId);
        let dbUserId: string;
        let role: AppRole;

        if (existing.length > 0) {
          dbUserId = existing[0].id;
          role =
            isEnvAdmin || existing[0].role === "ADMIN" ? "ADMIN" : "VOTER";
          await db
            .update(users)
            .set({
              discordUsername: normalizedUsername,
              discordDisplayName: displayName,
              avatarUrl,
              discordAccessToken: accessToken ?? existing[0].discordAccessToken,
              discordGuildIds:
                fetchedGuildIdsJson ?? existing[0].discordGuildIds,
              guildCheckedAt: fetchedGuildIdsJson
                ? now
                : existing[0].guildCheckedAt,
              role,
              updatedAt: now,
            })
            .where(eq(users.id, dbUserId));
        } else {
          dbUserId = crypto.randomUUID();
          role = isEnvAdmin ? "ADMIN" : "VOTER";
          await db.insert(users).values({
            id: dbUserId,
            discordId,
            discordUsername: normalizedUsername,
            discordDisplayName: displayName,
            avatarUrl,
            discordAccessToken: accessToken,
            discordGuildIds: fetchedGuildIdsJson,
            guildCheckedAt: fetchedGuildIdsJson ? now : null,
            role,
            createdAt: now,
            updatedAt: now,
          });
        }

        token.userId = dbUserId;
        token.discordUsername = normalizedUsername;
        token.discordDisplayName = displayName;
        token.avatarUrl = avatarUrl;
        token.role = role;
      } else if (account?.provider === "dev-discord" && user) {
        const u = user as unknown as {
          id: string;
          discordUsername: string;
          discordDisplayName: string;
          avatarUrl: string | null;
          role: AppRole;
        };
        token.userId = u.id;
        token.discordUsername = u.discordUsername;
        token.discordDisplayName = u.discordDisplayName;
        token.avatarUrl = u.avatarUrl;
        token.role = u.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.userId || token.sub || "");
        session.user.discordUsername = String(
          token.discordUsername || "member"
        );
        session.user.discordDisplayName = String(
          token.discordDisplayName || session.user.name || "Member"
        );
        session.user.avatarUrl =
          typeof token.avatarUrl === "string" ? token.avatarUrl : null;
        session.user.role = token.role === "ADMIN" ? "ADMIN" : "VOTER";
        session.user.name = session.user.discordDisplayName;
        session.user.image = session.user.avatarUrl;
      }
      return session;
    },
  },
});
