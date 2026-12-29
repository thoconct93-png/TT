import { useState } from 'react';
import { Code2, Download, Gem, GitBranch } from 'lucide-react';
import { AndroidCodeView } from './components/AndroidCodeView';
import { GameView } from './components/GameView';
import { GitHubActionsView } from './components/GitHubActionsView';
import type { WorkspaceTab } from './types/game';
import { downloadAndroidProjectZip } from './utils/zipExport';

const NAV_ITEMS: { id: WorkspaceTab; label: string }[] = [
  { id: 'play', label: 'Chơi game' },
  { id: 'android', label: 'Mã Android' },
  { id: 'actions', label: 'GitHub Actions' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('play');
  const [zipBusy, setZipBusy] = useState(false);

  const handleDownloadZip = async () => {
    setZipBusy(true);
    try {
      await downloadAndroidProjectZip();
    } finally {
      setZipBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-slate-100">
      {/* Top Bar: strict 3-zone contract */}
      <header className="sticky top-0 z-30 h-14 border-b border-slate-800/90 bg-[#0B1220]/95 backdrop-blur-md">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('play')}
            className="shrink-0 whitespace-nowrap rounded-md text-base font-semibold tracking-tight text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
          >
            Kim Cương Việt
          </button>

          {/* Zone 2: 3 concise single-line nav links */}
          <nav aria-label="Điều hướng chính" className="hidden items-center gap-7 md:flex">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`shrink-0 whitespace-nowrap border-b-2 py-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                    active
                      ? 'border-amber-400 text-amber-300'
                      : 'border-transparent text-slate-400 hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={() => void handleDownloadZip()}
              disabled={zipBusy}
              className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-amber-500 px-3.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400 disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5" />
              {zipBusy ? 'Đang nén...' : 'Tải mã nguồn'}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 pb-24 sm:px-6 md:pb-12 lg:px-8">
        {activeTab === 'play' && <GameView onNavigateTab={setActiveTab} />}
        {activeTab === 'android' && (
          <AndroidCodeView onDownloadZip={() => void handleDownloadZip()} />
        )}
        {activeTab === 'actions' && (
          <GitHubActionsView onDownloadZip={() => void handleDownloadZip()} />
        )}
      </main>

      <footer className="hidden border-t border-slate-800/80 bg-[#0B1220] md:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4 text-xs text-slate-500 lg:px-8">
          <span>Kim Cương Việt · Game Match-3 8×8</span>
          <span>Dự án Android Kotlin &amp; GitHub Actions (Linux VM + Theos)</span>
        </div>
      </footer>

      {/* Mobile bottom tab navigation (56px height, total sticky <= 15%) */}
      <nav
        aria-label="Điều hướng di động"
        className="fixed right-0 bottom-0 left-0 z-30 grid h-14 grid-cols-3 border-t border-slate-800 bg-[#0B1220]/95 backdrop-blur-md md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = activeTab === item.id;
          const Icon =
            item.id === 'play' ? Gem : item.id === 'android' ? Code2 : GitBranch;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                active ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2 : 1.75} />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
