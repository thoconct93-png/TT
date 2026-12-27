# Thời Tiết Việt — Theos-compatible Makefile cho Linux VM
# Ghi chú kỹ thuật:
# Theos gốc được thiết kế để biên dịch tweak/ứng dụng iOS/Darwin.
# Trên máy ảo Linux (GitHub Actions ubuntu-latest), Makefile này xác nhận
# biến môi trường $THEOS và điều phối Gradle + Android SDK để tạo APK Android.

SHELL := /bin/bash
THEOS ?= $(HOME)/theos
APP_NAME := ThoiTietViet
APK_SOURCE := app/build/outputs/apk/debug/app-debug.apk
PACKAGE_DIR := packages
APK_OUTPUT := $(PACKAGE_DIR)/$(APP_NAME)-debug.apk
GRADLE := $(shell command -v gradle 2>/dev/null)

.PHONY: all package clean check-theos

all: package

check-theos:
	@echo "==> Kiểm tra môi trường Theos trên Linux VM"
	@echo "    THEOS=$(THEOS)"
	@if [ -d "$(THEOS)" ]; then \
		echo "    Đã tìm thấy thư mục Theos."; \
	else \
		echo "    Chưa cài đặt Theos tại $(THEOS) — vẫn tiếp tục biên dịch Android qua Gradle."; \
	fi
	@echo "    Java: $$(java -version 2>&1 | head -n 1)"
	@echo "    Gradle: $$(command -v gradle || echo 'chưa cài')"

package: check-theos
	@if [ -z "$(GRADLE)" ]; then \
		echo "Lỗi: Chưa tìm thấy Gradle trong PATH."; \
		exit 1; \
	fi
	@echo "==> Biên dịch gói Android debug APK..."
	gradle --no-daemon --max-workers=2 \
		-Dorg.gradle.internal.http.connectionTimeout=60000 \
		-Dorg.gradle.internal.http.socketTimeout=60000 \
		assembleDebug
	@mkdir -p $(PACKAGE_DIR)
	@cp $(APK_SOURCE) $(APK_OUTPUT)
	@echo "==> Hoàn tất: $(APK_OUTPUT)"

clean:
	@if [ -n "$(GRADLE)" ]; then gradle --no-daemon clean; fi
	@rm -rf $(PACKAGE_DIR) build app/build
