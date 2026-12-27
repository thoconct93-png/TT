#!/usr/bin/env bash
set -euo pipefail

echo "=== Kiểm tra môi trường Theos & Android SDK trên Linux VM ==="
echo "THEOS: ${THEOS:-<chưa đặt>}"
if [ -n "${THEOS:-}" ] && [ -d "$THEOS" ]; then
  echo "Trạng thái Theos: Đã cài đặt tại $THEOS"
else
  echo "Trạng thái Theos: Không tìm thấy thư mục Theos (Gradle vẫn sẽ tiếp tục build APK)."
fi
echo "ANDROID_HOME: ${ANDROID_HOME:-<chưa đặt>}"
command -v java && java -version 2>&1 | head -n 1 || true
command -v gradle && gradle --version | head -n 3 || true
