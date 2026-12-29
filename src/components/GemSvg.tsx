import { GEM_META } from '../game/diamondEngine';
import type { GemType, SpecialGem } from '../types/game';

interface GemSvgProps {
  type: GemType;
  special?: SpecialGem;
  className?: string;
}

export function GemSvg({ type, special = 'none', className = 'h-full w-full' }: GemSvgProps) {
  const meta = GEM_META[type];
  const gradId = `gem-${type}`;

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} drop-shadow-[0_3px_6px_rgba(0,0,0,0.45)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor={meta.light} />
          <stop offset="48%" stopColor={meta.fill} />
          <stop offset="100%" stopColor={meta.dark} />
        </linearGradient>
      </defs>

      {type === 'ruby' && (
        <g>
          <polygon
            points="21,8 43,8 56,21 56,43 43,56 21,56 8,43 8,21"
            fill={`url(#${gradId})`}
            stroke={meta.stroke}
            strokeWidth="1.6"
          />
          <polygon
            points="24,18 40,18 46,24 46,40 40,46 24,46 18,40 18,24"
            fill={meta.light}
            fillOpacity="0.28"
          />
          <polygon points="21,8 24,18 18,24 8,21" fill="#FFFFFF" fillOpacity="0.32" />
        </g>
      )}

      {type === 'sapphire' && (
        <g>
          <polygon
            points="32,6 54,28 32,58 10,28"
            fill={`url(#${gradId})`}
            stroke={meta.stroke}
            strokeWidth="1.6"
          />
          <polygon points="32,6 44,28 32,46 20,28" fill={meta.light} fillOpacity="0.32" />
          <polygon points="32,6 32,28 10,28" fill="#FFFFFF" fillOpacity="0.28" />
        </g>
      )}

      {type === 'emerald' && (
        <g>
          <polygon
            points="19,8 45,8 52,16 52,48 45,56 19,56 12,48 12,16"
            fill={`url(#${gradId})`}
            stroke={meta.stroke}
            strokeWidth="1.6"
          />
          <rect
            x="20"
            y="16"
            width="24"
            height="32"
            rx="3"
            fill={meta.light}
            fillOpacity="0.26"
          />
          <polygon points="19,8 45,8 40,16 24,16" fill="#FFFFFF" fillOpacity="0.35" />
        </g>
      )}

      {type === 'topaz' && (
        <g>
          <polygon
            points="32,6 58,32 32,58 6,32"
            fill={`url(#${gradId})`}
            stroke={meta.stroke}
            strokeWidth="1.6"
          />
          <polygon points="32,16 46,32 32,48 18,32" fill={meta.light} fillOpacity="0.3" />
          <polygon points="32,6 32,32 6,32" fill="#FFFFFF" fillOpacity="0.26" />
        </g>
      )}

      {type === 'amethyst' && (
        <g>
          <polygon
            points="32,7 55,22 48,49 32,58 16,49 9,22"
            fill={`url(#${gradId})`}
            stroke={meta.stroke}
            strokeWidth="1.6"
          />
          <polygon points="32,16 44,26 32,48 20,26" fill={meta.light} fillOpacity="0.3" />
          <polygon points="32,7 55,22 44,26 32,16" fill="#FFFFFF" fillOpacity="0.3" />
        </g>
      )}

      {type === 'aqua' && (
        <g>
          <polygon
            points="32,7 54,19 54,45 32,57 10,45 10,19"
            fill={`url(#${gradId})`}
            stroke={meta.stroke}
            strokeWidth="1.6"
          />
          <polygon
            points="32,16 45,24 45,40 32,48 19,40 19,24"
            fill={meta.light}
            fillOpacity="0.3"
          />
          <polygon points="32,7 54,19 45,24 32,16" fill="#FFFFFF" fillOpacity="0.34" />
        </g>
      )}

      {/* Subtle crown glint */}
      <circle cx="25" cy="21" r="2.8" fill="#FFFFFF" fillOpacity="0.72" />

      {/* Special power overlays */}
      {special === 'line-h' && (
        <g>
          <line
            x1="8"
            y1="32"
            x2="56"
            y2="32"
            stroke="#FFFFFF"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <polygon points="6,32 14,27 14,37" fill="#FFFFFF" />
          <polygon points="58,32 50,27 50,37" fill="#FFFFFF" />
        </g>
      )}
      {special === 'line-v' && (
        <g>
          <line
            x1="32"
            y1="8"
            x2="32"
            y2="56"
            stroke="#FFFFFF"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <polygon points="32,6 27,14 37,14" fill="#FFFFFF" />
          <polygon points="32,58 27,50 37,50" fill="#FFFFFF" />
        </g>
      )}
      {special === 'bomb' && (
        <g>
          <circle
            cx="32"
            cy="32"
            r="14"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="3.5"
          />
          <circle cx="32" cy="32" r="5" fill="#FEF3C7" />
        </g>
      )}
    </svg>
  );
}
