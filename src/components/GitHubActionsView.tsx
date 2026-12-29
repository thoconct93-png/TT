import { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  GitBranch,
  Info,
  Package,
  Terminal,
} from 'lucide-react';
import { GITHUB_ACTIONS_YAML } from '../data/projectBundle';
import { downloadSingleFile } from '../utils/zipExport';

interface GitHubActionsViewProps {
  onDownloadZip: () => void;
}

const PIPELINE_STEPS = [
  {
    index: '01',
    title: 'Tải mã nguồn từ kho GitHub',
    detail: 'Dùng actions/checkout@v4 trên máy ảo Linux ubuntu-latest.',
  },
  {
    index: '02',
    title: 'Cài đặt môi trường Theos trên Linux VM',
    detail: 'Cài gói build-essential, perl, fakeroot, make và clone Theos vào $THEOS.',
  },
  {
    index: '03',
    title: 'Thiết lập OpenJDK 17, Android SDK 34 & Gradle 8.7',
    detail: 'Tự động cấu hình mirror Maven Central của Google để tránh lỗi HTTP 429.',
  },
  {
    index: '04',
    title: 'Biên dịch APK qua Makefile & retry 3 lần',
    detail: 'Chạy make package (--max-workers=2) bên trong thư mục android/ để xuất debug APK.',
  },
  {
    index: '05',
    title: 'Xuất Artifact KimCuongViet-debug.apk',
    detail: 'Tải lên mục Artifacts của GitHub Actions (lưu 30 ngày) để cài đặt trực tiếp trên Android.',
  },
];

export function GitHubActionsView({ onDownloadZip }: GitHubActionsViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyYaml = async () => {
    await navigator.clipboard.writeText(GITHUB_ACTIONS_YAML);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            GitHub Actions · Linux VM + Theos
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Biên dịch tự động tệp cài đặt Android <code className="font-mono text-xs text-slate-200">KimCuongViet-debug.apk</code> khi đồng bộ GitHub.
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-amber-500 px-4 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400"
        >
          <Download className="h-4 w-4" />
          Tải mã nguồn (.zip)
        </button>
      </div>

      <section className="rounded-2xl border border-sky-500/30 bg-sky-950/35 p-5">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
          <div className="space-y-1 text-sm text-slate-300">
            <h2 className="font-semibold text-white">
              Lưu ý kỹ thuật về Theos &amp; chống lỗi HTTP 429
            </h2>
            <p className="leading-relaxed">
              Theos gốc hướng tới biên dịch ứng dụng/tweak iOS/Darwin. Trên máy ảo Linux{' '}
              <code className="font-mono text-xs text-slate-200">ubuntu-latest</code>, workflow này
              cài đặt môi trường <code className="font-mono text-xs text-slate-200">$THEOS</code> kết
              hợp <code className="font-mono text-xs text-slate-200">android/Makefile</code> để gọi
              Gradle 8.7 + Android SDK 34 và định tuyến tải thư viện qua{' '}
              <strong className="text-white">mirror Maven Central của Google</strong> nhằm tránh lỗi
              giới hạn tần suất HTTP 429.
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-700/60 bg-[#111B2E] p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Terminal className="h-4 w-4 text-amber-400" />
            Quy trình build trên máy ảo Linux
          </div>
          <ol className="mt-4 divide-y divide-slate-800">
            {PIPELINE_STEPS.map((step) => (
              <li key={step.index} className="flex items-start gap-4 py-3.5">
                <span className="pt-0.5 font-mono text-xs font-semibold text-amber-400 tabular-nums">
                  {step.index}
                </span>
                <div>
                  <p className="text-sm font-medium text-white">{step.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-2xl border border-slate-700/60 bg-[#111B2E] p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <GitBranch className="h-4 w-4 text-sky-400" />
            Hướng dẫn đồng bộ &amp; tải APK
          </div>
          <ol className="mt-4 space-y-3.5 text-sm text-slate-300">
            <li className="flex gap-3">
              <span className="font-semibold text-amber-400 tabular-nums">1.</span>
              <span>Bấm nút <strong>GitHub</strong> bên dưới khung trò chuyện để đẩy mã lên kho lưu trữ.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-semibold text-amber-400 tabular-nums">2.</span>
              <span>Mở kho GitHub → vào tab <strong>Actions</strong>.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-semibold text-amber-400 tabular-nums">3.</span>
              <span>Chạy workflow <strong>Build Android Diamond Game APK (Linux VM + Theos)</strong>.</span>
            </li>
            <li className="flex gap-3">
              <span className="font-semibold text-amber-400 tabular-nums">4.</span>
              <span>Tải <strong>KimCuongViet-android-apk</strong> tại mục <strong>Artifacts</strong> và cài tệp APK trên điện thoại.</span>
            </li>
          </ol>
          <div className="mt-6 flex items-center gap-2.5 rounded-xl bg-slate-900/90 px-3.5 py-3 text-xs text-slate-300">
            <Package className="h-4 w-4 shrink-0 text-amber-400" />
            <span>
              Đầu ra: <strong className="font-mono text-white">KimCuongViet-debug.apk</strong> · Android 7.0+ (API 24–34)
            </span>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-700/60 bg-[#070C17]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
          <span className="font-mono text-xs font-medium text-slate-100">
            .github/workflows/android-theos-build.yml
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopyYaml}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Đã sao chép
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Sao chép YAML
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => downloadSingleFile('android-theos-build.yml', GITHUB_ACTIONS_YAML)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Tải YAML
            </button>
          </div>
        </div>
        <div className="max-h-[500px] overflow-auto p-4">
          <pre className="font-mono text-[12px] leading-relaxed text-slate-200">
            <code>{GITHUB_ACTIONS_YAML}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
