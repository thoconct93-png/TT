import JSZip from 'jszip';
import { PROJECT_FILES } from '../data/projectBundle';

export async function downloadAndroidProjectZip(): Promise<void> {
  const zip = new JSZip();
  for (const file of PROJECT_FILES) {
    zip.file(file.path, file.content);
  }
  const readmeContent = `# Kim Cương Việt — Game Android Match-3 + GitHub Actions (Linux VM + Theos)

1. Đồng bộ toàn bộ kho lưu trữ này lên GitHub (nút GitHub).
2. Mở tab **Actions** để chạy workflow **Build Android Diamond Game APK (Linux VM + Theos)**.
3. Tải tệp **KimCuongViet-android-apk** ở mục **Artifacts** để nhận \`KimCuongViet-debug.apk\`.
`;
  zip.file('android/README.md', readmeContent);

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'kim-cuong-viet-android-theos.zip';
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
