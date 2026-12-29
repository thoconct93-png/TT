export type GemType = 'ruby' | 'sapphire' | 'emerald' | 'topaz' | 'amethyst' | 'aqua';

export type SpecialGem = 'none' | 'line-h' | 'line-v' | 'bomb';

export interface GemTile {
  id: number;
  type: GemType;
  special: SpecialGem;
  spawned?: boolean;
}

export interface GridCoord {
  row: number;
  col: number;
}

export interface HintCoords {
  a: GridCoord;
  b: GridCoord;
}

export type GameMode = 'levels' | 'zen';

export type GamePhase = 'TITLE' | 'PLAYING' | 'LEVEL_CLEAR' | 'GAME_OVER';

export type WorkspaceTab = 'play' | 'android' | 'actions';

export interface ScorePopup {
  id: number;
  row: number;
  col: number;
  text: string;
  isCombo: boolean;
}

export interface ProjectFileItem {
  path: string;
  label: string;
  category: 'workflow' | 'build' | 'kotlin' | 'layout' | 'script';
  language: string;
  description: string;
  content: string;
}
