import React from 'react';

export function NormalMoleSvg({ hit = false }) {
  return (
    <svg viewBox="0 0 120 120" className="sprite-svg" aria-hidden="true">
      {/* 身體陰影 */}
      <ellipse cx="60" cy="112" rx="40" ry="7" fill="rgba(62, 39, 35, 0.18)" />
      {/* 本體 */}
      <path
        d="M22 110 C22 46, 36 22, 60 22 C84 22, 98 46, 98 110 Z"
        fill="#a87042"
        stroke="#4e3120"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      {/* 肚子亮塊 */}
      <ellipse cx="60" cy="96" rx="23" ry="16" fill="#dfba94" />
      {/* 臉部淺色區 */}
      <ellipse cx="60" cy="64" rx="22" ry="15" fill="#f3d2b3" />
      {/* 耳朵 */}
      <circle cx="33" cy="36" r="8" fill="#8f5b32" stroke="#4e3120" strokeWidth="4" />
      <circle cx="87" cy="36" r="8" fill="#8f5b32" stroke="#4e3120" strokeWidth="4" />
      {/* 腮紅 */}
      <ellipse cx="36" cy="63" rx="6" ry="3.8" fill="#f58b94" opacity="0.85" />
      <ellipse cx="84" cy="63" rx="6" ry="3.8" fill="#f58b94" opacity="0.85" />

      {hit ? (
        <>
          {/* 暈眩 X 眼 */}
          <path d="M39 46 L49 54 M49 46 L39 54" stroke="#3b2316" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M71 46 L81 54 M81 46 L71 54" stroke="#3b2316" strokeWidth="3.8" strokeLinecap="round" />
          {/* 頭頂腫包與星星 */}
          <ellipse cx="60" cy="18" rx="9" ry="7" fill="#f27d72" stroke="#4e3120" strokeWidth="3" />
          <path d="M26 17 L30 10 L34 17 L26 13 L34 13 Z" fill="#ffd94a" stroke="#4e3120" strokeWidth="1.5" />
          <path d="M86 15 L90 8 L94 15 L86 11 L94 11 Z" fill="#ffd94a" stroke="#4e3120" strokeWidth="1.5" />
        </>
      ) : (
        <>
          {/* 圓亮大眼 */}
          <circle cx="44" cy="49" r="5.5" fill="#2d1b12" />
          <circle cx="76" cy="49" r="5.5" fill="#2d1b12" />
          <circle cx="42.5" cy="47" r="2" fill="#ffffff" />
          <circle cx="74.5" cy="47" r="2" fill="#ffffff" />
          {/* 頭頂呆毛 */}
          <path d="M58 22 Q54 10 47 13" fill="none" stroke="#4e3120" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M62 22 Q67 9 73 14" fill="none" stroke="#4e3120" strokeWidth="3.5" strokeLinecap="round" />
        </>
      )}

      {/* 鼻子與微笑 */}
      <ellipse cx="60" cy="57" rx="7" ry="4.8" fill="#e86f7c" stroke="#4e3120" strokeWidth="2.5" />
      <path
        d={hit ? 'M53 69 Q60 64 67 69' : 'M52 66 Q60 73 68 66'}
        fill="none"
        stroke="#4e3120"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* 門牙 */}
      {!hit && (
        <rect x="56.5" y="68" width="7" height="5.5" rx="1.5" fill="#ffffff" stroke="#4e3120" strokeWidth="2" />
      )}
      {/* 鬍鬚 */}
      <path d="M27 59 L39 61 M26 66 L39 65" stroke="#4e3120" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M93 59 L81 61 M94 66 L81 65" stroke="#4e3120" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function GoldenMoleSvg({ hit = false }) {
  return (
    <svg viewBox="0 0 120 120" className="sprite-svg" aria-hidden="true">
      {/* 金色光暈 */}
      <circle cx="60" cy="64" r="46" fill="#ffe57f" opacity="0.28" />
      {/* 皇冠 */}
      <path
        d="M42 26 L46 10 L55 19 L60 7 L65 19 L74 10 L78 26 Z"
        fill="#ffcf33"
        stroke="#4e3120"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="60" cy="20" r="2.6" fill="#ef4444" />
      {/* 金色本體 */}
      <path
        d="M23 110 C23 48, 37 25, 60 25 C83 25, 97 48, 97 110 Z"
        fill="#f7b928"
        stroke="#4e3120"
        strokeWidth="4.5"
        strokeLinejoin="round"
      />
      <ellipse cx="60" cy="96" rx="22" ry="15" fill="#fff0b3" />
      <ellipse cx="60" cy="65" rx="21" ry="14" fill="#ffe89e" />
      {/* 耳朵 */}
      <circle cx="33" cy="39" r="7.5" fill="#e09c14" stroke="#4e3120" strokeWidth="3.8" />
      <circle cx="87" cy="39" r="7.5" fill="#e09c14" stroke="#4e3120" strokeWidth="3.8" />
      {/* 腮紅 */}
      <ellipse cx="37" cy="64" rx="5.5" ry="3.5" fill="#ff7b89" opacity="0.85" />
      <ellipse cx="83" cy="64" rx="5.5" ry="3.5" fill="#ff7b89" opacity="0.85" />

      {hit ? (
        <>
          <path d="M40 48 L49 56 M49 48 L40 56" stroke="#3b2316" strokeWidth="3.8" strokeLinecap="round" />
          <path d="M71 48 L80 56 M80 48 L71 56" stroke="#3b2316" strokeWidth="3.8" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="44" cy="51" r="5.5" fill="#2d1b12" />
          <circle cx="76" cy="51" r="5.5" fill="#2d1b12" />
          <circle cx="42.5" cy="49" r="2" fill="#ffffff" />
          <circle cx="74.5" cy="49" r="2" fill="#ffffff" />
        </>
      )}

      {/* 鼻子與微笑 */}
      <ellipse cx="60" cy="59" rx="6.8" ry="4.5" fill="#f97316" stroke="#4e3120" strokeWidth="2.4" />
      <path d="M52 67 Q60 73 68 67" fill="none" stroke="#4e3120" strokeWidth="3" strokeLinecap="round" />
      {/* 閃亮星星裝飾 */}
      <path d="M18 46 L21 38 L24 46 L32 49 L24 52 L21 60 L18 52 L10 49 Z" fill="#fff176" stroke="#b45309" strokeWidth="1.5" />
      <path d="M98 34 L100 28 L102 34 L108 36 L102 38 L100 44 L98 38 L92 36 Z" fill="#fff176" stroke="#b45309" strokeWidth="1.5" />
    </svg>
  );
}

export function BombSvg({ hit = false }) {
  return (
    <svg viewBox="0 0 120 120" className="sprite-svg" aria-hidden="true">
      {hit ? (
        <>
          {/* 爆炸光波 */}
          <path
            d="M60 10 L71 32 L96 20 L86 46 L112 56 L89 72 L102 96 L74 88 L60 112 L46 88 L18 96 L31 72 L8 56 L34 46 L24 20 L49 32 Z"
            fill="#ff6b35"
            stroke="#4e3120"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <path
            d="M60 28 L68 44 L86 38 L78 54 L94 64 L76 72 L80 90 L60 80 L40 90 L44 72 L26 64 L42 54 L34 38 L52 44 Z"
            fill="#ffd94a"
          />
        </>
      ) : (
        <>
          {/* 導火線 */}
          <path d="M62 34 Q68 18 82 17" fill="none" stroke="#8c5a3c" strokeWidth="5" strokeLinecap="round" />
          {/* 火花 */}
          <circle cx="86" cy="16" r="7" fill="#ff9f1c" />
          <path d="M86 4 L88 13 L97 10 L90 17 L98 22 L88 21 L86 30 L83 21 L74 22 L81 17 L75 10 L84 13 Z" fill="#ffe066" />
          {/* 炸彈頭套 */}
          <rect x="49" y="30" width="22" height="10" rx="3" fill="#525b66" stroke="#262b31" strokeWidth="3.5" />
          {/* 炸彈球體 */}
          <circle cx="60" cy="72" r="35" fill="#3a404a" stroke="#20242a" strokeWidth="4.5" />
          {/* 球面反光 */}
          <ellipse cx="45" cy="56" rx="9" ry="5" transform="rotate(-30 45 56)" fill="#6c7582" opacity="0.7" />
          {/* 危險驚嘆號標記 */}
          <circle cx="60" cy="74" r="15" fill="#ef4444" stroke="#20242a" strokeWidth="3" />
          <rect x="57.5" y="64.5" width="5" height="11" rx="2.5" fill="#ffffff" />
          <circle cx="60" cy="81" r="2.8" fill="#ffffff" />
        </>
      )}
    </svg>
  );
}

export function MalletSvg({ className = '' }) {
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      {/* 木柄 */}
      <rect
        x="48"
        y="40"
        width="12"
        height="48"
        rx="6"
        transform="rotate(-32 54 64)"
        fill="#f0c27b"
        stroke="#4e3120"
        strokeWidth="4"
      />
      {/* 槌頭 */}
      <rect
        x="16"
        y="16"
        width="48"
        height="28"
        rx="10"
        transform="rotate(-32 40 30)"
        fill="#d97724"
        stroke="#4e3120"
        strokeWidth="4"
      />
      {/* 槌頭兩端高亮 */}
      <ellipse
        cx="21"
        cy="41"
        rx="6"
        ry="12"
        transform="rotate(-32 21 41)"
        fill="#fbbf24"
        stroke="#4e3120"
        strokeWidth="3"
      />
    </svg>
  );
}

export const Icons = {
  User: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  ),
  Trophy: ({ size = 20 }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
      <path d="M4 22h16" />
      <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
      <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
      <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
    </svg>
  ),
  VolumeOn: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
    </svg>
  ),
  VolumeOff: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
      <line x1="23" y1="9" x2="17" y2="15" />
      <line x1="17" y1="9" x2="23" y2="15" />
    </svg>
  ),
  Refresh: () => (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 2v6h-6" />
      <path d="M3 12a9 9 0 0 1 15-6.7L21 8" />
      <path d="M3 22v-6h6" />
      <path d="M21 12a9 9 0 0 1-15 6.7L3 16" />
    </svg>
  ),
  Close: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  ),
  Play: () => (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
      <polygon points="6 3 20 12 6 21 6 3" />
    </svg>
  ),
};
