#!/usr/bin/env bash
set -euo pipefail

DB_NAME="${1:-the-pool-award}"

if ! command -v turso >/dev/null 2>&1; then
  echo "❌ Chưa tìm thấy Turso CLI."
  echo "Cài đặt trên macOS bằng: brew install tursodatabase/tap/turso"
  echo "Hoặc: curl -sSfL https://get.tur.so/install.sh | bash"
  exit 1
fi

echo "🔐 Kiểm tra đăng nhập Turso..."
if ! turso auth whoami >/dev/null 2>&1; then
  turso auth login
fi

echo "🗄️ Đang tạo database '$DB_NAME' trên Turso (nếu chưa có)..."
if ! turso db show "$DB_NAME" >/dev/null 2>&1; then
  turso db create "$DB_NAME"
else
  echo "ℹ️ Database '$DB_NAME' đã tồn tại, tiếp tục lấy thông tin kết nối."
fi

DB_URL="$(turso db show "$DB_NAME" --url)"
DB_TOKEN="$(turso db tokens create "$DB_NAME")"

echo ""
echo "✅ Cấu hình biến môi trường cho Vercel / .env.local:"
echo "TURSO_DATABASE_URL=\"$DB_URL\""
echo "TURSO_AUTH_TOKEN=\"$DB_TOKEN\""
echo ""

export TURSO_DATABASE_URL="$DB_URL"
export TURSO_AUTH_TOKEN="$DB_TOKEN"

echo "🚀 Đang đẩy schema Drizzle lên Turso..."
npm run db:push

echo "🎉 Hoàn tất setup Turso cho The Pool Award!"
