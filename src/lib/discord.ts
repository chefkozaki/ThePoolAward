/**
 * Normalize a Discord username for reliable comparison and storage:
 * - trims whitespace
 * - strips leading `@`
 * - strips legacy `#0` discriminator if present
 * - lowercases
 */
export function normalizeDiscordUsername(
  input?: string | null
): string | null {
  if (!input) return null;
  let cleaned = input.trim();
  if (!cleaned) return null;
  while (cleaned.startsWith("@")) {
    cleaned = cleaned.slice(1).trim();
  }
  if (cleaned.endsWith("#0")) {
    cleaned = cleaned.slice(0, -2).trim();
  }
  cleaned = cleaned.toLowerCase();
  return cleaned || null;
}

/**
 * Returns true if the voter's Discord username matches the nominee's Discord username.
 */
export function isSelfVote(
  userDiscordUsername?: string | null,
  nomineeDiscordUsername?: string | null
): boolean {
  const user = normalizeDiscordUsername(userDiscordUsername);
  const nominee = normalizeDiscordUsername(nomineeDiscordUsername);
  if (!user || !nominee) return false;
  return user === nominee;
}

/**
 * Checks whether a Discord user is configured as an Admin via environment variables.
 */
export function isAdminDiscordUser(
  username?: string | null,
  discordId?: string | null
): boolean {
  const normalizedUsername = normalizeDiscordUsername(username);
  const adminUsernames = (process.env.ADMIN_DISCORD_USERNAMES || "")
    .split(",")
    .map((item) => normalizeDiscordUsername(item))
    .filter((item): item is string => Boolean(item));

  if (normalizedUsername && adminUsernames.includes(normalizedUsername)) {
    return true;
  }

  const trimmedId = discordId?.trim();
  if (trimmedId) {
    const adminIds = (process.env.ADMIN_DISCORD_IDS || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (adminIds.includes(trimmedId)) {
      return true;
    }
  }

  return false;
}

export function buildDiscordAvatarUrl(
  discordId?: string | null,
  avatarHash?: string | null
): string | null {
  if (!discordId) return null;
  if (avatarHash) {
    const ext = avatarHash.startsWith("a_") ? "gif" : "png";
    return `https://cdn.discordapp.com/avatars/${discordId}/${avatarHash}.${ext}?size=256`;
  }
  try {
    const index = Number((BigInt(discordId) >> BigInt(22)) % BigInt(6));
    return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
  } catch {
    return "https://cdn.discordapp.com/embed/avatars/0.png";
  }
}

export type FetchDiscordGuildsResult =
  | { ok: true; guildIds: string[] }
  | {
      ok: false;
      status: number;
      retryAfter?: number;
      reason: "UNAUTHORIZED" | "RATE_LIMITED" | "API_ERROR";
    };

/**
 * Fetches the list of Discord guild IDs the authenticated user belongs to
 * using the OAuth2 `guilds` scope (`GET /users/@me/guilds`).
 */
export async function fetchDiscordUserGuildIds(
  accessToken: string
): Promise<FetchDiscordGuildsResult> {
  try {
    const res = await fetch("https://discord.com/api/v10/users/@me/guilds", {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
      cache: "no-store",
    });

    if (res.status === 401 || res.status === 403) {
      return { ok: false, status: res.status, reason: "UNAUTHORIZED" };
    }

    if (res.status === 429) {
      const retryRaw = res.headers.get("retry-after");
      const retryAfter = retryRaw ? Number(retryRaw) : undefined;
      return {
        ok: false,
        status: 429,
        retryAfter: Number.isFinite(retryAfter) ? retryAfter : undefined,
        reason: "RATE_LIMITED",
      };
    }

    if (!res.ok) {
      return { ok: false, status: res.status, reason: "API_ERROR" };
    }

    const data = (await res.json()) as Array<{ id?: string }>;
    const guildIds = Array.isArray(data)
      ? data.map((g) => String(g.id)).filter(Boolean)
      : [];
    return { ok: true, guildIds };
  } catch {
    return { ok: false, status: 500, reason: "API_ERROR" };
  }
}

export function parseStoredGuildIds(raw?: string | null): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.map((item) => String(item)).filter(Boolean);
    }
    return [];
  } catch {
    return [];
  }
}

export function getEffectiveGuildConfig(settings: {
  requiredGuildId?: string | null;
  requiredGuildName?: string | null;
  discordInviteUrl?: string | null;
}) {
  const requiredGuildId =
    settings.requiredGuildId?.trim() ||
    process.env.DISCORD_REQUIRED_GUILD_ID?.trim() ||
    null;

  const requiredGuildName =
    settings.requiredGuildName?.trim() ||
    process.env.DISCORD_GUILD_NAME?.trim() ||
    "INTERPOOL";

  const discordInviteUrl =
    settings.discordInviteUrl?.trim() ||
    process.env.DISCORD_INVITE_URL?.trim() ||
    null;

  return {
    requiredGuildId,
    requiredGuildName,
    discordInviteUrl,
  };
}
