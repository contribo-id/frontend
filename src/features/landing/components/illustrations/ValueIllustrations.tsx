/**
 * Tiga ilustrasi kecil untuk blok manfaat. Animasinya (pop / draw-line) mulai
 * saat kartu induknya diberi kelas .is-visible oleh <Reveal>.
 */
import type { CSSProperties } from 'react';

const delay = (s: number) => ({ '--delay': `${s}s` }) as CSSProperties;

/** Grid ala grafik kontribusi GitHub yang terisi bertahap per kolom. */
export function HeatmapIllustration() {
  const COLS = 14;
  const ROWS = 5;
  const LEVELS = ['#efeee9', 'var(--color-brand-100)', 'var(--color-brand-200)', 'var(--color-brand-500)', 'var(--color-brand-600)'];

  // Intensitas semu tetapi deterministik, makin ke kanan makin ramai:
  // menggambarkan aktivitas yang tumbuh dari minggu ke minggu.
  const level = (c: number, r: number) => {
    const noise = (c * 7 + r * 13 + c * r) % 5;
    return Math.max(0, Math.min(4, Math.round((c / COLS) * 3 + noise / 2 - 1)));
  };

  return (
    <svg viewBox="0 0 196 92" className="h-auto w-full" aria-hidden="true">
      {Array.from({ length: COLS }).flatMap((_, c) =>
        Array.from({ length: ROWS }).map((__, r) => (
          <rect
            key={`${c}-${r}`}
            className="pop"
            x={4 + c * 13.5}
            y={4 + r * 13.5}
            width="10.5"
            height="10.5"
            rx="2.5"
            fill={LEVELS[level(c, r)]}
            style={delay(0.2 + c * 0.05)}
          />
        )),
      )}
      {/* Satu sel ditandai: PR yang terverifikasi */}
      <rect className="pop" x={4 + 12 * 13.5 - 2} y={4 + 2 * 13.5 - 2} width="14.5" height="14.5" rx="4" fill="none" stroke="var(--color-ink)" strokeWidth="1.5" style={delay(1.1)} />
    </svg>
  );
}

/** Potongan diff kode dengan komentar review yang muncul. */
export function ReviewIllustration() {
  return (
    <svg viewBox="0 0 196 92" className="h-auto w-full" aria-hidden="true">
      <rect x="2" y="4" width="192" height="58" rx="8" fill="#fff" stroke="var(--color-line)" />
      <rect x="2" y="16" width="192" height="14" fill="#fef2f2" />
      <rect x="2" y="30" width="192" height="14" fill="#ecfdf5" />
      <text x="10" y="13" fontSize="8" fill="#94a3b8" fontFamily="JetBrains Mono, monospace">menu.css</text>
      <text x="10" y="26" fontSize="8.5" fill="#b91c1c" fontFamily="JetBrains Mono, monospace">- color: #000;</text>
      <text x="10" y="40" fontSize="8.5" fill="#047857" fontFamily="JetBrains Mono, monospace">+ color: var(--fg);</text>
      <line className="draw-line" pathLength={1} x1="10" y1="54" x2="120" y2="54" stroke="#e2e8f0" strokeWidth="3" strokeLinecap="round" style={delay(0.3)} />
      <g className="pop" style={delay(0.8)}>
        <rect x="74" y="58" width="118" height="30" rx="8" fill="var(--color-ink)" />
        <circle cx="88" cy="73" r="7" fill="var(--color-brand-500)" />
        <text x="100" y="71" fontSize="8" fill="#fff" fontWeight="700">Rafi</text>
        <text x="100" y="81" fontSize="7.5" fill="#cbd5e1">Rapi! Tinggal 1 hal kecil</text>
      </g>
    </svg>
  );
}

/** Dua kanal komunikasi: kartu thread forum dan gelembung Discord. */
export function ChannelsIllustration() {
  return (
    <svg viewBox="0 0 196 92" className="h-auto w-full" aria-hidden="true">
      <g className="pop" style={delay(0.2)}>
        <rect x="2" y="6" width="120" height="44" rx="8" fill="#fff" stroke="var(--color-line)" />
        <rect x="10" y="14" width="34" height="9" rx="4.5" fill="var(--color-brand-100)" />
        <text x="27" y="21" fontSize="6.5" fontWeight="700" textAnchor="middle" fill="var(--color-brand-700)">forum</text>
        <rect x="10" y="29" width="96" height="5" rx="2.5" fill="#cbd5e1" />
        <rect x="10" y="38" width="64" height="5" rx="2.5" fill="#e2e8f0" />
      </g>
      <g className="pop" style={delay(0.55)}>
        <rect x="70" y="46" width="124" height="40" rx="12" fill="var(--color-brand-600)" />
        <text x="82" y="62" fontSize="7" fontWeight="700" fill="#c7c5fa">#web-dev · Discord</text>
        <text x="82" y="75" fontSize="8.5" fill="#fff">Pair 30 menit, yuk?</text>
      </g>
      <g className="pop" style={delay(0.95)}>
        <rect x="140" y="12" width="40" height="20" rx="10" fill="#fff" stroke="var(--color-line)" />
        <circle className="typing-dot" cx="152" cy="22" r="2.2" fill="#64748b" />
        <circle className="typing-dot" cx="160" cy="22" r="2.2" fill="#64748b" />
        <circle className="typing-dot" cx="168" cy="22" r="2.2" fill="#64748b" />
      </g>
    </svg>
  );
}
