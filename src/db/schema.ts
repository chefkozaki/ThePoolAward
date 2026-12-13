import {
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  discordId: text("discord_id").unique(),
  discordUsername: text("discord_username").notNull(),
  discordDisplayName: text("discord_display_name").notNull(),
  avatarUrl: text("avatar_url"),
  discordAccessToken: text("discord_access_token"),
  discordGuildIds: text("discord_guild_ids"),
  guildCheckedAt: integer("guild_checked_at"),
  role: text("role", { enum: ["VOTER", "ADMIN"] })
    .notNull()
    .default("VOTER"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const eventSettings = sqliteTable("event_settings", {
  id: integer("id").primaryKey().default(1),
  title: text("title").notNull().default("THE POOL AWARD"),
  subtitle: text("subtitle")
    .notNull()
    .default("Giải thưởng Tổng kết Cuối năm — Cộng đồng INTERPOOL"),
  year: integer("year").notNull().default(2026),
  heroDescription: text("hero_description").notNull(),
  votingStartAt: integer("voting_start_at"),
  votingEndAt: integer("voting_end_at"),
  allowVoteChange: integer("allow_vote_change").notNull().default(1),
  showWinners: integer("show_winners").notNull().default(0),
  nominationsOpen: integer("nominations_open").notNull().default(1),
  nominationsEndAt: integer("nominations_end_at"),
  rulesMarkdown: text("rules_markdown").notNull(),
  requiredGuildId: text("required_guild_id"),
  requiredGuildName: text("required_guild_name")
    .notNull()
    .default("INTERPOOL"),
  discordInviteUrl: text("discord_invite_url"),
  updatedAt: integer("updated_at").notNull(),
});

export const categories = sqliteTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  groupName: text("group_name").notNull().default("Hạng mục Chính"),
  coverImage: text("cover_image"),
  displayOrder: integer("display_order").notNull().default(0),
  status: text("status", { enum: ["DRAFT", "PUBLISHED", "CLOSED"] })
    .notNull()
    .default("PUBLISHED"),
  winnerNomineeId: text("winner_nominee_id"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const nominees = sqliteTable("nominees", {
  id: text("id").primaryKey(),
  categoryId: text("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  description: text("description").notNull().default(""),
  imageUrl: text("image_url"),
  discordUsername: text("discord_username"),
  externalUrl: text("external_url"),
  displayOrder: integer("display_order").notNull().default(0),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export const votes = sqliteTable(
  "votes",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "cascade" }),
    nomineeId: text("nominee_id")
      .notNull()
      .references(() => nominees.id, { onDelete: "cascade" }),
    createdAt: integer("created_at").notNull(),
    updatedAt: integer("updated_at").notNull(),
  },
  (table) => [
    uniqueIndex("votes_user_category_unique").on(
      table.userId,
      table.categoryId
    ),
  ]
);

export const communityNominations = sqliteTable("community_nominations", {
  id: text("id").primaryKey(),
  categoryId: text("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "cascade" }),
  submittedByUserId: text("submitted_by_user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  nomineeName: text("nominee_name").notNull(),
  subtitle: text("subtitle").notNull().default(""),
  reason: text("reason").notNull(),
  discordUsername: text("discord_username"),
  imageUrl: text("image_url"),
  externalUrl: text("external_url"),
  status: text("status", {
    enum: ["PENDING", "APPROVED", "MERGED", "REJECTED"],
  })
    .notNull()
    .default("PENDING"),
  approvedNomineeId: text("approved_nominee_id"),
  adminNote: text("admin_note"),
  createdAt: integer("created_at").notNull(),
  updatedAt: integer("updated_at").notNull(),
});

export type UserRow = typeof users.$inferSelect;
export type EventSettingRow = typeof eventSettings.$inferSelect;
export type CategoryRow = typeof categories.$inferSelect;
export type NomineeRow = typeof nominees.$inferSelect;
export type VoteRow = typeof votes.$inferSelect;
export type CommunityNominationRow = typeof communityNominations.$inferSelect;
