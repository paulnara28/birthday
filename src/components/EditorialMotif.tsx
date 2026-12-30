import type { GalleryItem } from '../types';

interface EditorialMotifProps {
  motif?: GalleryItem['motif'];
  title: string;
  dateLabel?: string;
}

interface MotifStyle {
  bg: string;
  glow: string;
  stroke: string;
  accent: string;
  frame: string;
  isDark: boolean;
}

const PALETTES: Record<NonNullable<GalleryItem['motif']>, MotifStyle> = {
  rose: {
    bg: 'radial-gradient(circle at 50% 35%, #FFF9FA 0%, #FCEEF1 58%, #F6DCE3 100%)',
    glow: 'rgba(242, 168, 194, 0.4)',
    stroke: '#B84E6F',
    accent: '#C8984E',
    frame: 'rgba(200, 152, 78, 0.34)',
    isDark: false,
  },
  envelope: {
    bg: 'radial-gradient(circle at 50% 32%, #FFFDFB 0%, #FCF3EC 60%, #F5E2D6 100%)',
    glow: 'rgba(223, 190, 130, 0.38)',
    stroke: '#B88337',
    accent: '#BE4B6C',
    frame: 'rgba(200, 152, 78, 0.36)',
    isDark: false,
  },
  camera: {
    bg: 'radial-gradient(circle at 50% 35%, #FFFDFB 0%, #FAF1EE 60%, #F2DFE0 100%)',
    glow: 'rgba(228, 184, 178, 0.38)',
    stroke: '#94655E',
    accent: '#C8984E',
    frame: 'rgba(184, 138, 126, 0.32)',
    isDark: false,
  },
  moon: {
    bg: 'radial-gradient(circle at 50% 30%, #5B3043 0%, #3E2130 55%, #2B1722 100%)',
    glow: 'rgba(232, 193, 120, 0.28)',
    stroke: '#FAF0E6',
    accent: '#E3BA6B',
    frame: 'rgba(227, 186, 107, 0.36)',
    isDark: true,
  },
  spark: {
    bg: 'radial-gradient(circle at 50% 35%, #FFFDF9 0%, #FCF2E8 60%, #F5DFCE 100%)',
    glow: 'rgba(223, 176, 98, 0.36)',
    stroke: '#B37E32',
    accent: '#BE4B6C',
    frame: 'rgba(200, 152, 78, 0.36)',
    isDark: false,
  },
  book: {
    bg: 'radial-gradient(circle at 50% 35%, #FFFAFB 0%, #FBEFF2 60%, #F2D8E0 100%)',
    glow: 'rgba(238, 176, 196, 0.36)',
    stroke: '#8D585C',
    accent: '#C8984E',
    frame: 'rgba(200, 152, 78, 0.34)',
    isDark: false,
  },
};

export function EditorialMotif({ motif = 'rose', title, dateLabel }: EditorialMotifProps) {
  const palette = PALETTES[motif] || PALETTES.rose;

  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden p-5 text-center select-none sm:p-6"
      style={{ background: palette.bg }}
      aria-label={title}
    >
      {/* Delicate inset gold keepsake frame with tiny corner diamonds */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 rounded-[10px] border transition-colors duration-500"
        style={{ borderColor: palette.frame }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[9px] left-[9px] h-1.5 w-1.5 rotate-45"
        style={{ backgroundColor: palette.accent }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[9px] right-[9px] h-1.5 w-1.5 rotate-45"
        style={{ backgroundColor: palette.accent }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[9px] left-[9px] h-1.5 w-1.5 rotate-45"
        style={{ backgroundColor: palette.accent }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[9px] right-[9px] h-1.5 w-1.5 rotate-45"
        style={{ backgroundColor: palette.accent }}
      />

      {/* Soft ambient radial glow behind emblem */}
      <div
        aria-hidden="true"
        className="animate-orb-glow pointer-events-none absolute h-36 w-36 rounded-full"
        style={{
          background: `radial-gradient(circle, ${palette.glow} 0%, transparent 70%)`,
        }}
      />

      <svg
        viewBox="0 0 180 180"
        className="animate-float-soft relative mb-2.5 h-24 w-24 transition-transform duration-700 ease-out group-hover:scale-110 sm:h-28 sm:w-28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle cx="90" cy="90" r="76" stroke={palette.stroke} strokeOpacity="0.16" strokeWidth="1" />
        <circle cx="90" cy="90" r="64" stroke={palette.accent} strokeOpacity="0.38" strokeWidth="0.8" strokeDasharray="3 4" />

        {motif === 'rose' && (
          <g stroke={palette.stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M90 132V78" />
            <path d="M90 108C76 108 68 99 68 89C78 89 86 96 90 108Z" fill="#DFB062" fillOpacity="0.28" />
            <path d="M90 98C104 98 112 89 112 79C102 79 94 86 90 98Z" fill="#DFB062" fillOpacity="0.28" />
            <path d="M90 78C78 78 70 67 74 56C79 58 85 52 90 46C95 52 101 58 106 56C110 67 102 78 90 78Z" fill={palette.stroke} fillOpacity="0.18" />
            <path d="M82 63C85 69 95 69 98 63" stroke={palette.accent} />
            <circle cx="90" cy="59" r="3.2" fill={palette.accent} stroke="none" />
          </g>
        )}

        {motif === 'envelope' && (
          <g stroke={palette.stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="44" y="62" width="92" height="62" rx="6" fill="#FFFFFF" fillOpacity="0.72" />
            <path d="M44 66L90 98L136 66" />
            <path d="M44 120L76 92" strokeOpacity="0.45" />
            <path d="M136 120L104 92" strokeOpacity="0.45" />
            <circle cx="90" cy="96" r="10.5" fill={palette.accent} fillOpacity="0.22" stroke={palette.accent} />
            <circle cx="90" cy="96" r="3.2" fill={palette.accent} stroke="none" />
          </g>
        )}

        {motif === 'camera' && (
          <g stroke={palette.stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="44" y="66" width="92" height="58" rx="7" fill="#FFFFFF" fillOpacity="0.62" />
            <path d="M68 66L75 54H105L112 66" fill="#FFFFFF" fillOpacity="0.62" />
            <circle cx="90" cy="95" r="18" />
            <circle cx="90" cy="95" r="9.5" stroke={palette.accent} fill={palette.accent} fillOpacity="0.14" />
            <circle cx="118" cy="79" r="2.8" fill={palette.accent} stroke="none" />
          </g>
        )}

        {motif === 'moon' && (
          <g stroke={palette.stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M104 52A35 35 0 1 0 126 106A27 27 0 1 1 104 52Z" fill={palette.accent} fillOpacity="0.26" stroke={palette.accent} />
            <path d="M115 58L117.2 65L124 67.2L117.2 69.5L115 76L112.8 69.5L106 67.2L112.8 65L115 58Z" fill={palette.accent} stroke="none" />
            <path d="M58 64L59.5 68L63.5 69.5L59.5 71L58 75L56.5 71L52.5 69.5L56.5 68L58 64Z" fill="#FAF0E6" stroke="none" opacity="0.88" />
            <circle cx="128" cy="94" r="1.8" fill="#FAF0E6" stroke="none" />
            <circle cx="72" cy="126" r="1.8" fill={palette.accent} stroke="none" />
            <circle cx="62" cy="108" r="1.2" fill="#F5C9D7" stroke="none" />
          </g>
        )}

        {motif === 'spark' && (
          <g stroke={palette.stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M90 48L97 83L132 90L97 97L90 132L83 97L48 90L83 83L90 48Z" fill={palette.accent} fillOpacity="0.16" />
            <circle cx="90" cy="90" r="6" fill={palette.accent} stroke="none" />
          </g>
        )}

        {motif === 'book' && (
          <g stroke={palette.stroke} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M46 58H78C85 58 90 62 90 68V126C90 121 85 118 78 118H46V58Z" fill="#FFFFFF" fillOpacity="0.6" />
            <path d="M134 58H102C95 58 90 62 90 68V126C90 121 95 118 102 118H134V58Z" fill="#FFFFFF" fillOpacity="0.6" />
            <line x1="58" y1="78" x2="78" y2="78" stroke={palette.accent} />
            <line x1="58" y1="90" x2="78" y2="90" strokeOpacity="0.45" />
            <line x1="102" y1="78" x2="122" y2="78" stroke={palette.accent} />
            <line x1="102" y1="90" x2="122" y2="90" strokeOpacity="0.45" />
          </g>
        )}
      </svg>

      {title && (
        <span
          className={`relative px-3 font-heading text-base font-semibold leading-snug tracking-[-0.01em] sm:text-lg ${
            palette.isDark ? 'text-[#FDF4EC]' : 'text-[#3B2626]'
          }`}
        >
          {title}
        </span>
      )}
      {dateLabel && (
        <span
          className={`relative mt-0.5 font-script text-[1.4rem] leading-tight sm:text-[1.55rem] ${
            palette.isDark ? 'text-[#E9C37B]' : 'text-[#B84E6F]'
          }`}
        >
          {dateLabel}
        </span>
      )}
    </div>
  );
}
