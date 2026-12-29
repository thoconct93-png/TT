import type { GemTile, GemType, GridCoord, HintCoords, SpecialGem } from '../types/game';

export const BOARD_SIZE = 8;
export const GEM_TYPES: GemType[] = [
  'ruby',
  'sapphire',
  'emerald',
  'topaz',
  'amethyst',
  'aqua',
];

export const GEM_META: Record<
  GemType,
  { label: string; fill: string; light: string; dark: string; stroke: string }
> = {
  ruby: {
    label: 'Hồng ngọc',
    fill: '#E11D48',
    light: '#FDA4AF',
    dark: '#881337',
    stroke: '#FECDD3',
  },
  sapphire: {
    label: 'Lam ngọc',
    fill: '#0284C7',
    light: '#7DD3FC',
    dark: '#0C4A6E',
    stroke: '#BAE6FD',
  },
  emerald: {
    label: 'Lục bảo',
    fill: '#059669',
    light: '#6EE7B7',
    dark: '#064E3B',
    stroke: '#A7F3D0',
  },
  topaz: {
    label: 'Hoàng ngọc',
    fill: '#D97706',
    light: '#FDE68A',
    dark: '#78350F',
    stroke: '#FEF3C7',
  },
  amethyst: {
    label: 'Thạch anh tím',
    fill: '#7C3AED',
    light: '#C4B5FD',
    dark: '#4C1D95',
    stroke: '#DDD6FE',
  },
  aqua: {
    label: 'Bích ngọc',
    fill: '#0891B2',
    light: '#67E8F9',
    dark: '#164E63',
    stroke: '#CFFAFE',
  },
};

let tileIdCounter = 1;

export function nextTileId(): number {
  return tileIdCounter++;
}

function randomType(): GemType {
  return GEM_TYPES[Math.floor(Math.random() * GEM_TYPES.length)];
}

export function createTile(type: GemType = randomType(), special: SpecialGem = 'none', spawned = false): GemTile {
  return {
    id: nextTileId(),
    type,
    special,
    spawned,
  };
}

export function cloneBoard(board: (GemTile | null)[][]): (GemTile | null)[][] {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)));
}

export function areAdjacent(a: GridCoord, b: GridCoord): boolean {
  return Math.abs(a.row - b.row) + Math.abs(a.col - b.col) === 1;
}

export function swapCells<T extends GemTile | null>(board: T[][], a: GridCoord, b: GridCoord): T[][] {
  const next = board.map((row) => row.map((cell) => (cell ? ({ ...cell } as T) : cell)));
  const tmp = next[a.row][a.col];
  next[a.row][a.col] = next[b.row][b.col];
  next[b.row][b.col] = tmp;
  return next;
}

export interface MatchGroup {
  cells: GridCoord[];
  orientation: 'h' | 'v';
  type: GemType;
}

export function findMatchGroups(board: (GemTile | null)[][]): MatchGroup[] {
  const groups: MatchGroup[] = [];

  // Horizontal
  for (let r = 0; r < BOARD_SIZE; r++) {
    let start = 0;
    for (let c = 1; c <= BOARD_SIZE; c++) {
      const prev = board[r][c - 1]?.type ?? null;
      const curr = c < BOARD_SIZE ? (board[r][c]?.type ?? null) : null;
      if (curr === null || curr !== prev) {
        if (prev && c - start >= 3) {
          const cells: GridCoord[] = [];
          for (let k = start; k < c; k++) cells.push({ row: r, col: k });
          groups.push({ cells, orientation: 'h', type: prev });
        }
        start = c;
      }
    }
  }

  // Vertical
  for (let c = 0; c < BOARD_SIZE; c++) {
    let start = 0;
    for (let r = 1; r <= BOARD_SIZE; r++) {
      const prev = board[r - 1][c]?.type ?? null;
      const curr = r < BOARD_SIZE ? (board[r][c]?.type ?? null) : null;
      if (curr === null || curr !== prev) {
        if (prev && r - start >= 3) {
          const cells: GridCoord[] = [];
          for (let k = start; k < r; k++) cells.push({ row: k, col: c });
          groups.push({ cells, orientation: 'v', type: prev });
        }
        start = r;
      }
    }
  }

  return groups;
}

export function findValidHint(board: (GemTile | null)[][]): HintCoords | null {
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const candidates: GridCoord[] = [
        { row: r, col: c + 1 },
        { row: r + 1, col: c },
      ];
      for (const n of candidates) {
        if (n.row < BOARD_SIZE && n.col < BOARD_SIZE) {
          const swapped = swapCells(board, { row: r, col: c }, n);
          if (findMatchGroups(swapped).length > 0) {
            return { a: { row: r, col: c }, b: n };
          }
        }
      }
    }
  }
  return null;
}

export function createPlayableBoard(): GemTile[][] {
  for (let attempt = 0; attempt < 25; attempt++) {
    const grid: GemTile[][] = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      const row: GemTile[] = [];
      for (let c = 0; c < BOARD_SIZE; c++) {
        let picked = randomType();
        let guard = 0;
        while (
          guard < 24 &&
          ((c >= 2 && row[c - 1].type === picked && row[c - 2].type === picked) ||
            (r >= 2 && grid[r - 1][c].type === picked && grid[r - 2][c].type === picked))
        ) {
          picked = randomType();
          guard++;
        }
        row.push(createTile(picked));
      }
      grid.push(row);
    }
    if (findValidHint(grid)) return grid;
  }
  // Safe fallback
  return Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => createTile(randomType()))
  );
}

export function shufflePlayableBoard(board: (GemTile | null)[][]): GemTile[][] {
  const pool: GemTile[] = [];
  for (let r = 0; r < BOARD_SIZE; r++) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const cell = board[r][c];
      if (cell) pool.push({ ...cell, spawned: false });
    }
  }
  for (let attempt = 0; attempt < 25; attempt++) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const candidate: GemTile[][] = [];
    let idx = 0;
    for (let r = 0; r < BOARD_SIZE; r++) {
      const row: GemTile[] = [];
      for (let c = 0; c < BOARD_SIZE; c++) {
        row.push(pool[idx++] ?? createTile());
      }
      candidate.push(row);
    }
    if (findMatchGroups(candidate).length === 0 && findValidHint(candidate)) {
      return candidate;
    }
  }
  return createPlayableBoard();
}

export interface ClearStepOutcome {
  clearedCoords: GridCoord[];
  specialsTriggered: boolean;
  spawnSpecials: { coord: GridCoord; tile: GemTile }[];
  anchorCenter: GridCoord;
}

export function computeClearStep(
  board: (GemTile | null)[][],
  groups: MatchGroup[],
  preferredAnchors: GridCoord[] = []
): ClearStepOutcome {
  const key = (p: GridCoord) => `${p.row},${p.col}`;
  const toClearMap = new Map<string, GridCoord>();
  const spawnSpecials: { coord: GridCoord; tile: GemTile }[] = [];

  for (const g of groups) {
    for (const cell of g.cells) {
      toClearMap.set(key(cell), cell);
    }
    if (g.cells.length >= 4) {
      const preferred = g.cells.find((cell) =>
        preferredAnchors.some((p) => p.row === cell.row && p.col === cell.col)
      );
      const anchor = preferred ?? g.cells[Math.floor(g.cells.length / 2)];
      const special: SpecialGem =
        g.cells.length >= 5 ? 'bomb' : g.orientation === 'h' ? 'line-h' : 'line-v';
      spawnSpecials.push({
        coord: anchor,
        tile: createTile(g.type, special, false),
      });
    }
  }

  // BFS trigger special gems inside cleared area
  const queue = Array.from(toClearMap.values());
  let specialsTriggered = false;
  while (queue.length > 0) {
    const pos = queue.shift()!;
    const tile = board[pos.row][pos.col];
    if (!tile || tile.special === 'none') continue;
    specialsTriggered = true;

    if (tile.special === 'line-h') {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const np = { row: pos.row, col: c };
        if (!toClearMap.has(key(np))) {
          toClearMap.set(key(np), np);
          queue.push(np);
        }
      }
    } else if (tile.special === 'line-v') {
      for (let r = 0; r < BOARD_SIZE; r++) {
        const np = { row: r, col: pos.col };
        if (!toClearMap.has(key(np))) {
          toClearMap.set(key(np), np);
          queue.push(np);
        }
      }
    } else if (tile.special === 'bomb') {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = pos.row + dr;
          const nc = pos.col + dc;
          if (nr >= 0 && nr < BOARD_SIZE && nc >= 0 && nc < BOARD_SIZE) {
            const np = { row: nr, col: nc };
            if (!toClearMap.has(key(np))) {
              toClearMap.set(key(np), np);
              queue.push(np);
            }
          }
        }
      }
    }
  }

  const clearedCoords = Array.from(toClearMap.values());
  const avgRow = Math.round(clearedCoords.reduce((s, p) => s + p.row, 0) / clearedCoords.length);
  const avgCol = Math.round(clearedCoords.reduce((s, p) => s + p.col, 0) / clearedCoords.length);

  return {
    clearedCoords,
    specialsTriggered,
    spawnSpecials,
    anchorCenter: { row: avgRow, col: avgCol },
  };
}

export function applyClearAndRefill(
  board: (GemTile | null)[][],
  outcome: ClearStepOutcome
): GemTile[][] {
  const next = cloneBoard(board);
  for (const p of outcome.clearedCoords) {
    next[p.row][p.col] = null;
  }
  for (const s of outcome.spawnSpecials) {
    next[s.coord.row][s.coord.col] = s.tile;
  }

  const filled: GemTile[][] = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => createTile())
  );

  for (let c = 0; c < BOARD_SIZE; c++) {
    let writeRow = BOARD_SIZE - 1;
    for (let r = BOARD_SIZE - 1; r >= 0; r--) {
      const cell = next[r][c];
      if (cell) {
        filled[writeRow][c] = { ...cell, spawned: false };
        writeRow--;
      }
    }
    for (let r = writeRow; r >= 0; r--) {
      filled[r][c] = createTile(randomType(), 'none', true);
    }
  }
  return filled;
}

export function getLevelConfig(level: number): { target: number; moves: number } {
  return {
    target: 1000 + (level - 1) * 450,
    moves: Math.max(14, 22 - Math.floor((level - 1) / 2)),
  };
}
