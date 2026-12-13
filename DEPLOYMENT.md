# Hướng dẫn Triển khai The Pool Award (INTERPOOL) lên Turso & Vercel

## 1. Tạo Discord OAuth Application
1. Truy cập [Discord Developer Portal](https://discord.com/developers/applications) → **New Application** (đặt tên `The Pool Award`).
2. Vào mục **OAuth2 → General**:
   - Copy **Client ID** → dán vào `AUTH_DISCORD_ID`.
   - Nhấn **Reset Secret** để lấy **Client Secret** → dán vào `AUTH_DISCORD_SECRET`.
3. Trong mục **Redirects**, thêm:
   - Local: `http://localhost:3000/api/auth/callback/discord`
   - Production (Vercel): `https://<ten-mien-cua-ban>.vercel.app/api/auth/callback/discord`

---

## 2. Thiết lập Database Turso (libSQL)
Bạn có thể chạy nhanh script có sẵn:
```bash
chmod +x scripts/setup-turso.sh
./scripts/setup-turso.sh the-pool-award
```
Hoặc làm thủ công bằng Turso CLI / Turso Dashboard:
1. Cài Turso CLI & đăng nhập: `turso auth login`
2. Tạo DB: `turso db create the-pool-award`
3. Lấy URL: `turso db show the-pool-award --url` → `TURSO_DATABASE_URL`
4. Tạo token: `turso db tokens create the-pool-award` → `TURSO_AUTH_TOKEN`
5. Đẩy schema lên Turso:
   ```bash
   TURSO_DATABASE_URL="libsql://..." TURSO_AUTH_TOKEN="..." npm run db:push
   ```
   *(Lưu ý: Hệ thống cũng có hàm `ensureSchema()` tự động khởi tạo bảng & cài đặt mặc định ngay lần request đầu tiên nếu database còn trống.)*

---

## 3. Deploy lên Vercel
1. Đẩy mã nguồn lên GitHub/GitLab/Bitbucket và Import vào **Vercel**.
2. Trong phần **Environment Variables** của dự án Vercel, thêm đầy đủ:
   - `TURSO_DATABASE_URL`: `libsql://...`
   - `TURSO_AUTH_TOKEN`: token vừa tạo
   - `AUTH_SECRET`: chuỗi ngẫu nhiên (tạo bằng `openssl rand -base64 32`)
   - `AUTH_DISCORD_ID`: Discord Client ID
   - `AUTH_DISCORD_SECRET`: Discord Client Secret
   - `ADMIN_DISCORD_USERNAMES`: danh sách Discord username được làm Admin, cách nhau bởi dấu phẩy (VD: `kozaki,mod_a`)
   - `ADMIN_DISCORD_IDS`: *(tùy chọn)* danh sách Discord User ID số được làm Admin
3. Nhấn **Deploy**.

---

## 4. Lưu ý về Anti-Self-Vote & Giới hạn Server Discord
- **Chống tự bình chọn:** Khi tạo hoặc sửa đề cử trong **Admin Panel → Quản lý Đề cử**, nhập **Discord Username** của thành viên được đề cử (có thể gõ `@username` hoặc `username`, hệ thống tự chuẩn hóa). Khi thành viên trùng khớp đăng nhập, nút bình chọn đề cử đó sẽ bị khóa và API trả về `403 SELF_VOTE_FORBIDDEN`.
- **Chỉ cho phép thành viên Server INTERPOOL bình chọn:**
  - Ứng dụng dùng Discord OAuth scope `identify guilds` (không cần mời Bot vào server).
  - Vào **Admin Panel → Cài đặt Giải thưởng → Giới hạn thành viên Server Discord**, nhập **Discord Server ID** và **Link mời (Invite URL)** (hoặc đặt qua biến môi trường `DISCORD_REQUIRED_GUILD_ID`, `DISCORD_INVITE_URL`).
  - Lưu ý: Nếu tài khoản đã đăng nhập trước khi bật tính năng kiểm tra server, người dùng chỉ cần đăng nhập lại Discord một lần để cấp quyền `guilds`.
