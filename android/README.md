# Thời Tiết Việt — Dự án Android + GitHub Actions (Linux VM + Theos)

Dự án Android gốc bằng Kotlin sử dụng API thời tiết thực tế miễn phí từ **Open-Meteo** (không cần API key), kèm workflow **GitHub Actions** chạy trên máy ảo Linux (`ubuntu-latest`) có cài đặt môi trường **Theos** và điều phối biên dịch APK qua `Makefile` + `Gradle 8.7`.

## Lưu ý kỹ thuật về Theos và Android
- **Theos** vốn được thiết kế cho việc xây dựng tweak/ứng dụng iOS & Darwin (có thể chạy trên Linux VM).
- Vì hệ điều hành Android yêu cầu định dạng gói **APK** (biên dịch bởi **OpenJDK 17 + Android SDK + Gradle**), workflow trong `.github/workflows/android-theos-build.yml` thực hiện đầy đủ cả hai bước:
  1. Thiết lập môi trường **Theos** trên Linux VM (`$THEOS`).
  2. Gọi `android/Makefile` (`make package`) để kiểm tra Theos và biên dịch ra tệp cài đặt `ThoiTietViet-debug.apk`.

## Cách chạy build và tải APK
1. Bấm đồng bộ sang **GitHub** từ giao diện dự án.
2. Mở kho lưu trữ trên GitHub → chọn tab **Actions**.
3. Chọn workflow **Build Android Weather APK (Linux VM + Theos)** (tự động chạy khi push hoặc bấm **Run workflow**).
4. Khi hoàn tất, tải tệp **ThoiTietViet-android-apk** ở mục **Artifacts**, giải nén lấy `ThoiTietViet-debug.apk` và cài đặt trên điện thoại Android.
