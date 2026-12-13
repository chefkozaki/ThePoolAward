import { client, db } from "./index";
import { eventSettings } from "./schema";
import { eq } from "drizzle-orm";

let schemaPromise: Promise<void> | null = null;

export const DEFAULT_HERO_DESCRIPTION =
  "Đêm vinh danh những gương mặt nổi bật, khoảnh khắc bùng nổ và những đóng góp đáng nhớ nhất trong suốt một năm qua của đại gia đình INTERPOOL.";

export const DEFAULT_RULES_MARKDOWN = `### Thể lệ bình chọn The Pool Award
1. **Xác thực bằng Discord:** Mỗi thành viên INTERPOOL đăng nhập bằng tài khoản Discord chính chủ để tham gia bình chọn.
2. **Mỗi hạng mục 1 phiếu:** Bạn được chọn 01 đề cử xuất sắc nhất cho mỗi hạng mục. Khi cổng bình chọn còn mở, bạn có thể thay đổi lựa chọn nếu Ban Tổ Chức cho phép.
3. **Chống bình chọn cho bản thân:** Hệ thống tự động đối chiếu Discord Username của đề cử và tài khoản đang đăng nhập — thành viên có tên trong đề cử sẽ không thể tự bình chọn cho chính mình ở hạng mục đó.
4. **Minh bạch & Công bằng:** Mọi lượt bình chọn được lưu trữ và thống kê trực tiếp để đảm bảo kết quả trung thực nhất cho cộng đồng INTERPOOL.`;

async function ensureColumn(
  table: string,
  column: string,
  definition: string
) {
  const info = await client.execute(`PRAGMA table_info(${table})`);
  const exists = info.rows.some((row) => String(row.name) === column);
  if (!exists) {
    await client.execute(
      `ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`
    );
  }
}

async function runSchemaInit() {
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      discord_id TEXT UNIQUE,
      discord_username TEXT NOT NULL,
      discord_display_name TEXT NOT NULL,
      avatar_url TEXT,
      discord_access_token TEXT,
      discord_guild_ids TEXT,
      guild_checked_at INTEGER,
      role TEXT NOT NULL DEFAULT 'VOTER',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS event_settings (
      id INTEGER PRIMARY KEY DEFAULT 1,
      title TEXT NOT NULL DEFAULT 'THE POOL AWARD',
      subtitle TEXT NOT NULL DEFAULT 'Giải thưởng Tổng kết Cuối năm — Cộng đồng INTERPOOL',
      year INTEGER NOT NULL DEFAULT 2026,
      hero_description TEXT NOT NULL,
      voting_start_at INTEGER,
      voting_end_at INTEGER,
      allow_vote_change INTEGER NOT NULL DEFAULT 1,
      show_winners INTEGER NOT NULL DEFAULT 0,
      nominations_open INTEGER NOT NULL DEFAULT 1,
      nominations_end_at INTEGER,
      rules_markdown TEXT NOT NULL,
      required_guild_id TEXT,
      required_guild_name TEXT NOT NULL DEFAULT 'INTERPOOL',
      discord_invite_url TEXT,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      description TEXT NOT NULL DEFAULT '',
      group_name TEXT NOT NULL DEFAULT 'Hạng mục Chính',
      cover_image TEXT,
      display_order INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'PUBLISHED',
      winner_nominee_id TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS nominees (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      image_url TEXT,
      discord_username TEXT,
      external_url TEXT,
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS votes (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      nominee_id TEXT NOT NULL REFERENCES nominees(id) ON DELETE CASCADE,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS community_nominations (
      id TEXT PRIMARY KEY,
      category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      submitted_by_user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      nominee_name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      reason TEXT NOT NULL,
      discord_username TEXT,
      image_url TEXT,
      external_url TEXT,
      status TEXT NOT NULL DEFAULT 'PENDING',
      approved_nominee_id TEXT,
      admin_note TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE UNIQUE INDEX IF NOT EXISTS votes_user_category_unique ON votes (user_id, category_id)`,
    `CREATE INDEX IF NOT EXISTS nominees_category_idx ON nominees (category_id)`,
    `CREATE INDEX IF NOT EXISTS votes_category_idx ON votes (category_id)`,
    `CREATE INDEX IF NOT EXISTS votes_nominee_idx ON votes (nominee_id)`,
    `CREATE INDEX IF NOT EXISTS community_nominations_category_idx ON community_nominations (category_id)`,
    `CREATE INDEX IF NOT EXISTS community_nominations_status_idx ON community_nominations (status)`,
  ];

  for (const sql of statements) {
    await client.execute(sql);
  }

  // Idempotent migrations for existing local.db / Turso tables
  await ensureColumn("users", "discord_access_token", "TEXT");
  await ensureColumn("users", "discord_guild_ids", "TEXT");
  await ensureColumn("users", "guild_checked_at", "INTEGER");
  await ensureColumn("event_settings", "required_guild_id", "TEXT");
  await ensureColumn(
    "event_settings",
    "required_guild_name",
    "TEXT NOT NULL DEFAULT 'INTERPOOL'"
  );
  await ensureColumn("event_settings", "discord_invite_url", "TEXT");
  await ensureColumn(
    "event_settings",
    "nominations_open",
    "INTEGER NOT NULL DEFAULT 1"
  );
  await ensureColumn("event_settings", "nominations_end_at", "INTEGER");

  const existing = await db
    .select()
    .from(eventSettings)
    .where(eq(eventSettings.id, 1))
    .limit(1);

  if (existing.length === 0) {
    const now = Date.now();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;
    await db.insert(eventSettings).values({
      id: 1,
      title: "THE POOL AWARD",
      subtitle: "Giải thưởng Tổng kết Cuối năm — Cộng đồng INTERPOOL",
      year: new Date().getFullYear(),
      heroDescription: DEFAULT_HERO_DESCRIPTION,
      votingStartAt: now - 60 * 60 * 1000,
      votingEndAt: now + thirtyDaysMs,
      allowVoteChange: 1,
      showWinners: 0,
      nominationsOpen: 1,
      nominationsEndAt: now + 14 * 24 * 60 * 60 * 1000,
      rulesMarkdown: DEFAULT_RULES_MARKDOWN,
      requiredGuildId: process.env.DISCORD_REQUIRED_GUILD_ID?.trim() || null,
      requiredGuildName:
        process.env.DISCORD_GUILD_NAME?.trim() || "INTERPOOL",
      discordInviteUrl: process.env.DISCORD_INVITE_URL?.trim() || null,
      updatedAt: now,
    });
  }
}

export async function ensureSchema(): Promise<void> {
  if (!schemaPromise) {
    schemaPromise = runSchemaInit().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }
  return schemaPromise;
}
