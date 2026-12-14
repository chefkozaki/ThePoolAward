import { normalizeDiscordUsername } from "@/lib/discord";

export interface SyncCandidateNominee {
  id: string;
  discordUsername: string | null;
}

/**
 * Finds other nominee records that share the same normalized Discord username
 * as the edited nominee's previous or next Discord username.
 *
 * Returns an empty list if the resulting Discord username is empty/null so
 * clearing a nominee's Discord username never clears other nominees.
 */
export function findSyncedNomineeMatches<T extends SyncCandidateNominee>(
  nominees: T[],
  currentId: string,
  prevDiscordUsername?: string | null,
  nextDiscordUsername?: string | null
): T[] {
  const prevNorm = normalizeDiscordUsername(prevDiscordUsername);
  const nextNorm = normalizeDiscordUsername(nextDiscordUsername);

  if (!nextNorm) {
    return [];
  }

  const targetKeys = new Set<string>([nextNorm]);
  if (prevNorm) {
    targetKeys.add(prevNorm);
  }

  return nominees.filter((item) => {
    if (item.id === currentId) return false;
    const itemNorm = normalizeDiscordUsername(item.discordUsername);
    return Boolean(itemNorm && targetKeys.has(itemNorm));
  });
}

export interface NomineeProfilePatchInput {
  name?: string;
  subtitle?: string;
  imageUrl?: string | null;
  externalUrl?: string | null;
  discordUsername?: string | null;
}

export interface NomineeProfileSyncPayload {
  name?: string;
  subtitle?: string;
  imageUrl?: string | null;
  externalUrl?: string | null;
  discordUsername?: string | null;
}

/**
 * Builds the profile-only update payload for syncing across nominees sharing
 * the same Discord username. Category-specific fields (`categoryId`,
 * `description`, `displayOrder`) are intentionally excluded.
 */
export function buildNomineeProfileSyncPayload(
  data: NomineeProfilePatchInput,
  resolved: {
    name: string;
    subtitle: string;
    imageUrl: string | null;
    externalUrl: string | null;
    discordUsername: string | null;
  }
): NomineeProfileSyncPayload {
  const payload: NomineeProfileSyncPayload = {};

  if (data.name !== undefined) {
    payload.name = resolved.name;
  }
  if (data.subtitle !== undefined) {
    payload.subtitle = resolved.subtitle;
  }
  if (data.imageUrl !== undefined) {
    payload.imageUrl = resolved.imageUrl;
  }
  if (data.externalUrl !== undefined) {
    payload.externalUrl = resolved.externalUrl;
  }
  if (data.discordUsername !== undefined) {
    payload.discordUsername = resolved.discordUsername;
  }

  return payload;
}
