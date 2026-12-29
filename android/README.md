# Kim Cương Việt — Game Android Match-3 + GitHub Actions (Linux VM + Theos)

Game ghép kim cương (Match-3) viết bằng **Kotlin** thuần (AndroidX + Canvas 2D), kèm workflow **GitHub Actions** chạy trên máy ảo Linux (`ubuntu-latest`) có cài đặt môi trường **Theos**, cấu hình **mirror Maven Central của Google** (khắc phục lỗi HTTP 429) và xuất tệp cài đặt `KimCuongViet-debug.apk`.

## Tính năng Android
- Bàn cờ 8×8 hỗ trợ cả **chạm** lẫn **vuốt** mượt mà.
- 6 loại đá quý với hình dạng đa giác khác nhau (dễ phân biệt màu sắc lẫn hình khối).
- Ghép 4 tạo **Tia Sét** xóa ngang/dọc, ghép 5 tạo **Bom Pha Lê** nổ vùng 3×3.
- Chế độ **Vượt màn** (giới hạn lượt & mục tiêu điểm) và **Tự do**.
- Lưu kỷ lục tự động trên máy bằng `SharedPreferences`, kèm nút **Gợi ý**, **Xáo lại** và **Chơi lại**.

## Cách xuất tệp APK qua GitHub Actions
1. Bấm đồng bộ sang **GitHub**.
2. Mở tab **Actions** → chạy workflow **Build Android Diamond Game APK (Linux VM + Theos)**.
3. Tải gói **KimCuongViet-android-apk** ở mục **Artifacts**, giải nén lấy `KimCuongViet-debug.apk`.
