import { useState } from 'react';
import { Check, Copy, Download, FileCode2, FolderGit2 } from 'lucide-react';
import { PROJECT_FILES } from '../data/projectBundle';
import { downloadSingleFile } from '../utils/zipExport';

interface AndroidCodeViewProps {
  onDownloadZip: () => void;
}

const CATEGORY_LABEL: Record<string, string> = {
  workflow: 'GitHub Actions',
  build: 'Gradle & Makefile',
  kotlin: 'Kotlin Game',
  layout: 'XML & Tài nguyên',
  script: 'Script Linux',
};

export function AndroidCodeView({ onDownloadZip }: AndroidCodeViewProps) {
  const [activePath, setActivePath] = useState(
    PROJECT_FILES.find((f) => f.label === 'DiamondBoardEngine.kt')?.path ?? PROJECT_FILES[0].path
  );
  const [copied, setCopied] = useState(false);

  const activeFile = PROJECT_FILES.find((f) => f.path === activePath) ?? PROJECT_FILES[0];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(activeFile.content);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">
            Mã nguồn Android Kotlin · Kim Cương Việt
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Tệp game nằm trong <code className="font-mono text-xs text-slate-200">android/</code> và{' '}
            <code className="font-mono text-xs text-slate-200">.github/workflows/</code> để GitHub Actions tự động biên dịch APK.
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

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <nav
          aria-label="Danh sách tệp mã nguồn Android"
          className="max-h-[580px] overflow-y-auto rounded-2xl border border-slate-700/60 bg-[#111B2E] p-3 lg:col-span-4"
        >
          <div className="mb-2 flex items-center gap-2 px-2.5 py-1.5 text-xs font-semibold text-slate-400">
            <FolderGit2 className="h-4 w-4 text-amber-400" />
            {PROJECT_FILES.length} tệp chính của dự án
          </div>
          <div className="space-y-0.5">
            {PROJECT_FILES.map((file) => {
              const active = file.path === activeFile.path;
              return (
                <button
                  key={file.path}
                  type="button"
                  onClick={() => setActivePath(file.path)}
                  className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'bg-slate-800 text-amber-300'
                      : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <FileCode2
                    className={`mt-0.5 h-4 w-4 shrink-0 ${
                      active ? 'text-amber-400' : 'text-slate-500'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs font-medium">{file.label}</p>
                    <p className="mt-0.5 truncate text-[11px] text-slate-400">
                      {CATEGORY_LABEL[file.category]}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </nav>

        <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-700/60 bg-[#070C17] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate font-mono text-xs font-medium text-slate-100">
                {activeFile.path}
              </p>
              <p className="mt-0.5 truncate text-xs text-slate-400">
                {activeFile.description}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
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
                    Sao chép
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => downloadSingleFile(activeFile.label, activeFile.content)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-100 transition-colors hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                Tải tệp
              </button>
            </div>
          </div>
          <div className="max-h-[520px] overflow-auto p-4">
            <pre className="font-mono text-[12px] leading-relaxed text-slate-200">
              <code>{activeFile.content}</code>
            </pre>
          </div>
        </section>
      </div>
    </div>
  );
}
