import JSZip from 'jszip';
import { PROJECT_FILES } from '../data/projectBundle';

export async function downloadAndroidProjectZip(): Promise<void> {
  const zip = new JSZip();
  for (const file of PROJECT_FILES) {
    zip.file(file.path, file.content);
  }
  const readmeContent = `# Thời Tiết Việt — Android + GitHub Actions (Linux VM + Theos)

1. Giải nén thư mục này và đẩy lên kho lưu trữ GitHub.
2. Mở tab **Actions** trên GitHub để chạy workflow **Build Android Weather APK (Linux VM + Theos)**.
3. Sau khi hoàn tất, tải tệp **ThoiTietViet-android-apk** ở mục **Artifacts** để nhận \`ThoiTietViet-debug.apk\`.
`;
  zip.file('android/README.md', readmeContent);

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'thoi-tiet-viet-android-theos.zip';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSingleFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
