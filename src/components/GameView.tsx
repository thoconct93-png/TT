import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Code2,
  GitBranch,
  Lightbulb,
  RotateCcw,
  Shuffle,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  BOARD_SIZE,
  applyClearAndRefill,
  areAdjacent,
  computeClearStep,
  createPlayableBoard,
  findMatchGroups,
  findValidHint,
  getLevelConfig,
  shufflePlayableBoard,
  swapCells,
} from '../game/diamondEngine';
import {
  playGameOverSound,
  playInvalidSound,
  playLevelClearSound,
  playMatchSound,
  playSwapSound,
} from '../game/sound';
import type {
  GameMode,
  GamePhase,
  GemTile,
  GridCoord,
  HintCoords,
  ScorePopup,
  WorkspaceTab,
} from '../types/game';
import { GemSvg } from './GemSvg';

const STORAGE_KEYS = {
  best: 'kimcuongviet_best_score_v1',
  maxLevel: 'kimcuongviet_max_level_v1',
  sound: 'kimcuongviet_sound_v1',
} as const;

const ARENA_BG = '/src/assets/images/diamond_arena_bg_1798587778890.jpg';
const APP_ICON = '/src/assets/images/diamond_app_icon_1798587779807.jpg';

interface GameViewProps {
  onNavigateTab: (tab: WorkspaceTab) => void;
}

function readStoredNumber(key: string, fallback: number): number {
  try {
    const raw = localStorage.getItem(key);
    const num = raw ? Number(raw) : NaN;
    return Number.isFinite(num) ? num : fallback;
  } catch {
    return fallback;
  }
}

export function GameView({ onNavigateTab }: GameViewProps) {
  const [board, setBoard] = useState<GemTile[][]>(() => createPlayableBoard());
  const [phase, setPhase] = useState<GamePhase>('PLAYING');
  const [mode, setMode] = useState<GameMode>('levels');
  const [level, setLevel] = useState<number>(1);
  const [score, setScore] = useState<number>(0);
  const [levelStartScore, setLevelStartScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(() => readStoredNumber(STORAGE_KEYS.best, 0));
  const [maxLevel, setMaxLevel] = useState<number>(() => readStoredNumber(STORAGE_KEYS.maxLevel, 1));
  const [movesLeft, setMovesLeft] = useState<number>(() => getLevelConfig(1).moves);
  const [targetScore, setTargetScore] = useState<number>(() => getLevelConfig(1).target);
  const [lastCombo, setLastCombo] = useState<number>(0);
  const [statusMessage, setStatusMessage] = useState<string>('Chạm hoặc vuốt 2 viên kề nhau để ghép 3');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.sound) !== 'off';
    } catch {
      return true;
    }
  });

  const [selected, setSelected] = useState<GridCoord | null>(null);
  const [hint, setHint] = useState<HintCoords | null>(null);
  const [clearingKeys, setClearingKeys] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState<boolean>(false);
  const [popups, setPopups] = useState<ScorePopup[]>([]);

  const dragStartRef = useRef<{ coord: GridCoord; x: number; y: number } | null>(null);
  const popupIdRef = useRef(1);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (score > bestScore) {
      setBestScore(score);
      try {
        localStorage.setItem(STORAGE_KEYS.best, String(score));
      } catch {
        // Ignore storage error
      }
    }
  }, [score, bestScore]);

  useEffect(() => {
    if (level > maxLevel) {
      setMaxLevel(level);
      try {
        localStorage.setItem(STORAGE_KEYS.maxLevel, String(level));
      } catch {
        // Ignore storage error
      }
    }
  }, [level, maxLevel]);

  const toggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEYS.sound, next ? 'on' : 'off');
      } catch {
        // Ignore storage error
      }
      return next;
    });
  };

  const wait = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));

  const pushPopup = useCallback((coord: GridCoord, text: string, isCombo: boolean) => {
    const id = popupIdRef.current++;
    setPopups((prev) => [...prev.slice(-4), { id, row: coord.row, col: coord.col, text, isCombo }]);
    window.setTimeout(() => {
      if (mountedRef.current) {
        setPopups((prev) => prev.filter((p) => p.id !== id));
      }
    }, 760);
  }, []);

  const resetToLevel = useCallback((nextLevel: number, nextMode: GameMode, keepScore: boolean) => {
    const cfg = getLevelConfig(nextLevel);
    const baseScore = keepScore ? score : 0;
    setMode(nextMode);
    setLevel(nextLevel);
    setScore(baseScore);
    setLevelStartScore(baseScore);
    setTargetScore(baseScore + cfg.target);
    setMovesLeft(cfg.moves);
    setLastCombo(0);
    setBoard(createPlayableBoard());
    setSelected(null);
    setHint(null);
    setClearingKeys(new Set());
    setBusy(false);
    setPopups([]);
    setPhase('PLAYING');
    setStatusMessage(
      nextMode === 'zen'
        ? 'Chế độ tự do: chơi thoải mái không giới hạn lượt'
        : `Mục tiêu màn ${nextLevel}: đạt ${(baseScore + cfg.target).toLocaleString('vi-VN')} điểm`
    );
  }, [score]);

  const executeSwap = useCallback(async (a: GridCoord, b: GridCoord) => {
    if (busy || phase !== 'PLAYING') return;
    if (b.row < 0 || b.row >= BOARD_SIZE || b.col < 0 || b.col >= BOARD_SIZE) return;
    if (!areAdjacent(a, b)) return;

    setSelected(null);
    setHint(null);
    const swapped = swapCells(board, a, b);
    const firstGroups = findMatchGroups(swapped);

    if (firstGroups.length === 0) {
      playInvalidSound(soundEnabled);
      setStatusMessage('Nước đi chưa tạo được hàng 3 viên cùng loại');
      return;
    }

    playSwapSound(soundEnabled);
    setBusy(true);
    setBoard(swapped);

    const nextMoves = mode === 'zen' ? movesLeft : Math.max(0, movesLeft - 1);
    if (mode === 'levels') {
      setMovesLeft(nextMoves);
    }

    let currentBoard: GemTile[][] = swapped;
    let groups = firstGroups;
    let combo = 0;
    let totalScoreGained = 0;

    while (groups.length > 0 && mountedRef.current) {
      combo++;
      const outcome = computeClearStep(currentBoard, groups, combo === 1 ? [a, b] : []);
      const keySet = new Set(outcome.clearedCoords.map((p) => `${p.row},${p.col}`));
      setClearingKeys(keySet);
      const stepPoints = outcome.clearedCoords.length * 15 * combo;
      totalScoreGained += stepPoints;

      playMatchSound(soundEnabled, combo, outcome.specialsTriggered || outcome.spawnSpecials.length > 0);
      pushPopup(
        outcome.anchorCenter,
        combo > 1 ? `+${stepPoints} · x${combo}` : `+${stepPoints}`,
        combo > 1
      );

      await wait(195);
      if (!mountedRef.current) return;

      currentBoard = applyClearAndRefill(currentBoard, outcome);
      setClearingKeys(new Set());
      setBoard(currentBoard);

      await wait(180);
      if (!mountedRef.current) return;

      groups = findMatchGroups(currentBoard);
    }

    const updatedScore = score + totalScoreGained;
    setScore(updatedScore);
    setLastCombo(combo);

    if (!findValidHint(currentBoard)) {
      const reshuffled = shufflePlayableBoard(currentBoard);
      setBoard(reshuffled);
      setStatusMessage('Hết nước đi, đã tự động xáo lại bàn cờ');
    } else if (combo >= 2) {
      setStatusMessage(`Combo x${combo} · +${totalScoreGained.toLocaleString('vi-VN')} điểm`);
    } else {
      setStatusMessage(`+${totalScoreGained.toLocaleString('vi-VN')} điểm`);
    }

    setBusy(false);

    if (mode === 'levels') {
      if (updatedScore >= targetScore) {
        setPhase('LEVEL_CLEAR');
        playLevelClearSound(soundEnabled);
      } else if (nextMoves <= 0) {
        setPhase('GAME_OVER');
        playGameOverSound(soundEnabled);
      }
    }
  }, [busy, phase, board, soundEnabled, mode, movesLeft, score, targetScore, pushPopup]);

  const handleCellPointerDown = (coord: GridCoord, clientX: number, clientY: number) => {
    if (busy || phase !== 'PLAYING') return;
    dragStartRef.current = { coord, x: clientX, y: clientY };
  };

  const handleCellPointerUp = (coord: GridCoord, clientX: number, clientY: number) => {
    if (busy || phase !== 'PLAYING') {
      dragStartRef.current = null;
      return;
    }

    const start = dragStartRef.current;
    dragStartRef.current = null;

    if (start) {
      const dx = clientX - start.x;
      const dy = clientY - start.y;
      if (Math.abs(dx) > 22 || Math.abs(dy) > 22) {
        const target =
          Math.abs(dx) > Math.abs(dy)
            ? { row: start.coord.row, col: start.coord.col + (dx > 0 ? 1 : -1) }
            : { row: start.coord.row + (dy > 0 ? 1 : -1), col: start.coord.col };
        void executeSwap(start.coord, target);
        return;
      }
    }

    if (!selected) {
      setSelected(coord);
    } else if (selected.row === coord.row && selected.col === coord.col) {
      setSelected(null);
    } else if (areAdjacent(selected, coord)) {
      void executeSwap(selected, coord);
    } else {
      setSelected(coord);
    }
  };

  const handleHint = () => {
    if (busy || phase !== 'PLAYING') return;
    const found = findValidHint(board);
    if (found) {
      setHint(found);
      setStatusMessage('Hai ô viền xanh dương có thể đổi chỗ cho nhau');
    } else {
      setBoard(shufflePlayableBoard(board));
      setStatusMessage('Đã xáo lại bàn cờ để có nước đi mới');
    }
  };

  const handleShuffle = () => {
    if (busy || phase !== 'PLAYING') return;
    setSelected(null);
    setHint(null);
    setBoard(shufflePlayableBoard(board));
    setStatusMessage('Đã xáo lại các viên kim cương');
  };

  const progressDenom = Math.max(1, targetScore - levelStartScore);
  const progressPct =
    mode === 'zen'
      ? 100
      : Math.min(100, Math.max(0, Math.round(((score - levelStartScore) / progressDenom) * 100)));

  return (
    <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
      {/* Left: Playable Diamond Board Arena */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-700/60 bg-[#0D1526] p-3 sm:p-6 lg:col-span-7">
        <img
          src={ARENA_BG}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0B1220]/70 via-[#0B1220]/45 to-[#0B1220]/80"
        />

        <div className="relative z-10 mx-auto max-w-[540px]">
          {/* Compact board status line */}
          <div className="mb-3 flex items-center justify-between gap-3 px-1 text-xs text-slate-300">
            <span className="truncate font-medium">{statusMessage}</span>
            {lastCombo >= 2 && (
              <span className="shrink-0 font-semibold text-amber-400 tabular-nums">
                Combo x{lastCombo}
              </span>
            )}
          </div>

          {/* 8x8 Interactive Grid */}
          <div
            className="relative grid aspect-square w-full touch-none select-none grid-cols-8 gap-1 rounded-2xl border border-slate-600/50 bg-[#0B1220]/80 p-1.5 backdrop-blur-sm sm:gap-1.5 sm:p-2"
            role="grid"
            aria-label="Bàn cờ ghép kim cương 8 nhân 8"
          >
            {board.map((row, r) =>
              row.map((tile, c) => {
                const key = `${r},${c}`;
                const isSelected = selected?.row === r && selected?.col === c;
                const isHinted =
                  hint !== null &&
                  ((hint.a.row === r && hint.a.col === c) || (hint.b.row === r && hint.b.col === c));
                const isClearing = clearingKeys.has(key);

                return (
                  <button
                    key={tile.id}
                    type="button"
                    aria-label={`Ô ${r + 1},${c + 1}`}
                    onPointerDown={(e) => handleCellPointerDown({ row: r, col: c }, e.clientX, e.clientY)}
                    onPointerUp={(e) => handleCellPointerUp({ row: r, col: c }, e.clientX, e.clientY)}
                    className={`relative flex aspect-square items-center justify-center rounded-lg p-[10%] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:rounded-xl ${
                      (r + c) % 2 === 0 ? 'bg-slate-800/60' : 'bg-slate-900/65'
                    } ${isSelected ? 'scale-105 ring-2 ring-amber-400 bg-slate-700/80' : 'hover:bg-slate-700/50'} ${
                      isHinted ? 'animate-hint-glow' : ''
                    }`}
                  >
                    <span
                      className={`block h-full w-full ${
                        isClearing ? 'animate-gem-pop' : tile.spawned ? 'animate-gem-drop' : ''
                      }`}
                    >
                      <GemSvg type={tile.type} special={tile.special} />
                    </span>
                  </button>
                );
              })
            )}

            {/* Floating score popups */}
            {popups.map((popup) => (
              <div
                key={popup.id}
                style={{
                  left: `${((popup.col + 0.5) / BOARD_SIZE) * 100}%`,
                  top: `${((popup.row + 0.5) / BOARD_SIZE) * 100}%`,
                }}
                className={`animate-score-float pointer-events-none absolute z-20 whitespace-nowrap font-bold tabular-nums drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${
                  popup.isCombo ? 'text-base text-amber-300' : 'text-sm text-white'
                }`}
              >
                {popup.text}
              </div>
            ))}

            {/* Level Clear / Game Over Modal Overlay */}
            {(phase === 'LEVEL_CLEAR' || phase === 'GAME_OVER') && (
              <div className="absolute inset-0 z-30 flex items-center justify-center rounded-2xl bg-[#0B1220]/85 p-5 backdrop-blur-sm">
                <div className="w-full max-w-xs rounded-2xl border border-slate-700 bg-[#111B2E] p-6 text-center">
                  <img
                    src={APP_ICON}
                    alt="Biểu tượng Kim Cương Việt"
                    referrerPolicy="no-referrer"
                    className="mx-auto h-14 w-14 rounded-2xl object-cover"
                  />
                  <h2 className="mt-4 text-xl font-semibold text-white">
                    {phase === 'LEVEL_CLEAR' ? `Vượt màn ${level}` : 'Hết lượt đi'}
                  </h2>
                  <p className="mt-1.5 text-sm text-slate-300 tabular-nums">
                    Điểm hiện tại: <strong className="text-amber-400">{score.toLocaleString('vi-VN')}</strong>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                    Kỷ lục cá nhân: {bestScore.toLocaleString('vi-VN')}
                  </p>

                  <div className="mt-5 flex flex-col gap-2">
                    {phase === 'LEVEL_CLEAR' ? (
                      <button
                        type="button"
                        onClick={() => resetToLevel(level + 1, 'levels', true)}
                        className="min-h-[44px] w-full rounded-xl bg-amber-500 px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
                      >
                        Sang màn {level + 1}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => resetToLevel(1, 'levels', false)}
                        className="min-h-[44px] w-full rounded-xl bg-amber-500 px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-amber-400"
                      >
                        Chơi lại
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => resetToLevel(1, 'zen', false)}
                      className="min-h-[40px] w-full rounded-xl border border-slate-700 bg-slate-800/80 px-4 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
                    >
                      Chuyển sang chế độ Tự do
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Right: HUD, Controls & Android Hub */}
      <aside className="space-y-5 lg:col-span-5">
        {/* Identity & Scoreboard */}
        <section className="rounded-2xl border border-slate-700/60 bg-[#111B2E] p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src={APP_ICON}
                alt="Biểu tượng ứng dụng Kim Cương Việt trên Android"
                referrerPolicy="no-referrer"
                className="h-11 w-11 rounded-xl object-cover"
              />
              <div>
                <h1 className="text-lg font-semibold tracking-tight text-white">
                  Kim Cương Việt
                </h1>
                <p className="text-xs text-slate-400">
                  Màn {level} · Kỷ lục màn {maxLevel}
                </p>
              </div>
            </div>

            {/* Mode segmented toggle */}
            <div className="flex shrink-0 items-center rounded-xl bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => resetToLevel(1, 'levels', false)}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  mode === 'levels'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Vượt màn
              </button>
              <button
                type="button"
                onClick={() => resetToLevel(1, 'zen', false)}
                className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  mode === 'zen'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Tự do
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-800 pt-4">
            <div>
              <p className="text-xs text-slate-400">Điểm</p>
              <p className="mt-1 text-2xl font-semibold text-white tabular-nums">
                {score.toLocaleString('vi-VN')}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">Kỷ lục</p>
              <p className="mt-1 text-2xl font-semibold text-amber-400 tabular-nums">
                {bestScore.toLocaleString('vi-VN')}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Lượt còn</p>
              <p className="mt-1 text-2xl font-semibold text-sky-400 tabular-nums">
                {mode === 'zen' ? '∞' : movesLeft}
              </p>
            </div>
          </div>

          {mode === 'levels' && (
            <div className="mt-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Tiến độ mục tiêu</span>
                <span className="tabular-nums text-slate-200">
                  {score.toLocaleString('vi-VN')} / {targetScore.toLocaleString('vi-VN')}
                </span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-400 to-amber-400 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleHint}
              disabled={busy}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 disabled:opacity-50"
            >
              <Lightbulb className="h-4 w-4 text-sky-400" />
              Gợi ý
            </button>
            <button
              type="button"
              onClick={handleShuffle}
              disabled={busy}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 disabled:opacity-50"
            >
              <Shuffle className="h-4 w-4 text-amber-400" />
              Xáo lại
            </button>
            <button
              type="button"
              onClick={toggleSound}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700"
            >
              {soundEnabled ? (
                <>
                  <Volume2 className="h-4 w-4 text-emerald-400" />
                  Âm thanh: Bật
                </>
              ) : (
                <>
                  <VolumeX className="h-4 w-4 text-slate-400" />
                  Âm thanh: Tắt
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => resetToLevel(1, mode, false)}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-amber-500 px-3 text-xs font-semibold text-slate-950 transition-colors hover:bg-amber-400"
            >
              <RotateCcw className="h-4 w-4" />
              Chơi lại
            </button>
          </div>
        </section>

        {/* Special gems rules */}
        <section className="rounded-2xl border border-slate-700/60 bg-[#111B2E] p-5">
          <h2 className="text-sm font-semibold text-white">Viên đặc biệt</h2>
          <div className="mt-3 space-y-3 text-xs text-slate-300">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 shrink-0">
                <GemSvg type="sapphire" special="line-h" />
              </div>
              <div>
                <p className="font-medium text-white">Tia Sét (Ghép 4 viên)</p>
                <p className="text-slate-400">Quét sạch toàn bộ hàng ngang hoặc cột dọc.</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 shrink-0">
                <GemSvg type="topaz" special="bomb" />
              </div>
              <div>
                <p className="font-medium text-white">Bom Pha Lê (Ghép 5 viên)</p>
                <p className="text-slate-400">Kích nổ vùng 3×3 xung quanh và nhân điểm combo.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Android build quick links */}
        <section className="rounded-2xl border border-slate-700/60 bg-[#111B2E] p-5">
          <h2 className="text-sm font-semibold text-white">Dự án Android &amp; GitHub Actions</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-400">
            Mã nguồn Kotlin gốc của game đã sẵn sàng trong thư mục{' '}
            <code className="font-mono text-slate-200">android/</code> kèm workflow máy ảo Linux Theos và mirror Maven Central của Google.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <button
              type="button"
              onClick={() => onNavigateTab('android')}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700"
            >
              <Code2 className="h-4 w-4 text-sky-400" />
              Xem mã nguồn Kotlin Android
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('actions')}
              className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/80 px-4 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700"
            >
              <GitBranch className="h-4 w-4 text-amber-400" />
              Xem workflow Linux Theos &amp; APK
            </button>
          </div>
        </section>
      </aside>
    </div>
  );
}
