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
    detail: 'Cài gói phụ thuộc build-essential, perl, fakeroot, make và clone kho Theos vào $THEOS.',
  },
  {
    index: '03',
    title: 'Thiết lập OpenJDK 17 & Android SDK 34',
    detail: 'Cài Temurin JDK 17, platforms;android-34, build-tools;34.0.0 và Gradle 8.7.',
  },
  {
    index: '04',
    title: 'Biên dịch APK qua Makefile & Gradle',
    detail: 'Chạy make check-theos và make package bên trong android/ để xuất tệp debug APK.',
  },
  {
    index: '05',
    title: 'Xuất Artifact tải về máy',
    detail: 'Đẩy tệp ThoiTietViet-debug.apk lên mục Artifacts của GitHub Actions (lưu 30 ngày).',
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
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-slate-900">
            GitHub Actions · Linux VM + Theos
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Workflow tự động biên dịch tệp cài đặt Android APK mỗi khi đồng bộ hoặc đẩy mã lên GitHub.
          </p>
        </div>
        <button
          type="button"
          onClick={onDownloadZip}
          className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-sky-700 px-4 text-xs font-semibold text-white transition-colors hover:bg-sky-800"
        >
          <Download className="h-4 w-4" />
          Tải bộ dự án (.zip)
        </button>
      </div>

      {/* Technical clarification note */}
      <section className="rounded-2xl border border-sky-200 bg-sky-50/70 p-5">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-700" />
          <div className="space-y-1 text-sm text-slate-700">
            <h2 className="font-semibold text-slate-900">
              Lưu ý kỹ thuật về Theos và ứng dụng Android
            </h2>
            <p className="leading-relaxed">
              Theos gốc được thiết kế để biên dịch tweak và ứng dụng cho hệ sinh thái iOS/Darwin trên
              macOS hoặc Linux. Để tạo ra tệp <code className="font-mono text-xs">.apk</code> cài đặt
              được trên Android, workflow này thiết lập đầy đủ môi trường{' '}
              <code className="font-mono text-xs">$THEOS</code> trên máy ảo Linux{' '}
              <code className="font-mono text-xs">ubuntu-latest</code> kết hợp với{' '}
              <code className="font-mono text-xs">android/Makefile</code> tương thích Theos để điều
              phối OpenJDK 17, Android SDK 34 và Gradle 8.7.
            </p>
          </div>
        </div>
      </section>

      {/* Pipeline steps + Sync guide */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Terminal className="h-4 w-4 text-sky-700" />
            Quy trình biên dịch trên máy ảo Linux (ubuntu-latest)
          </div>
          <ol className="mt-4 divide-y divide-slate-100">
            {PIPELINE_STEPS.map((step) => (
              <li key={step.index} className="flex items-start gap-4 py-3.5">
                <span className="font-mono text-xs font-semibold text-sky-700 tabular-nums pt-0.5">
                  {step.index}
                </span>
                <div>
                  <p className="text-sm font-medium text-slate-900">{step.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{step.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <GitBranch className="h-4 w-4 text-sky-700" />
            Các bước lấy tệp APK từ GitHub
          </div>
          <ol className="mt-4 space-y-3.5 text-sm text-slate-700">
            <li className="flex gap-3">
              <span className="font-semibold text-slate-900 tabular-nums">1.</span>
              <span>
                Bấm nút đồng bộ <strong>GitHub</strong> ngay bên dưới khung trò chuyện để kết nối và đẩy dự án lên kho lưu trữ.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-semibold text-slate-900 tabular-nums">2.</span>
              <span>
                Mở kho GitHub vừa tạo, chuyển sang tab <strong>Actions</strong>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-semibold text-slate-900 tabular-nums">3.</span>
              <span>
                Workflow <strong>Build Android Weather APK (Linux VM + Theos)</strong> sẽ tự chạy khi push hoặc bấm <strong>Run workflow</strong>.
              </span>
            </li>
            <li className="flex gap-3">
              <span className="font-semibold text-slate-900 tabular-nums">4.</span>
              <span>
                Cuộn xuống mục <strong>Artifacts</strong>, tải <strong>ThoiTietViet-android-apk</strong> và giải nén lấy tệp <code className="font-mono text-xs">ThoiTietViet-debug.apk</code>.
              </span>
            </li>
          </ol>

          <div className="mt-6 flex items-center gap-2.5 rounded-xl bg-slate-50 px-3.5 py-3 text-xs text-slate-600">
            <Package className="h-4 w-4 shrink-0 text-sky-700" />
            <span>
              Đầu ra: <strong className="font-mono text-slate-900">ThoiTietViet-debug.apk</strong> · Android 7.0+ (API 24–34)
            </span>
          </div>
        </section>
      </div>

      {/* Full Workflow YAML */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-950">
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
              onClick={() =>
                downloadSingleFile('android-theos-build.yml', GITHUB_ACTIONS_YAML)
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Tải YAML
            </button>
          </div>
        </div>
        <div className="max-h-[520px] overflow-auto p-4">
          <pre className="font-mono text-[12px] leading-relaxed text-slate-200">
            <code>{GITHUB_ACTIONS_YAML}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
