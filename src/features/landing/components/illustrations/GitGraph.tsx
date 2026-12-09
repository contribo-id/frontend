/**
 * Grafik git kecil untuk blok "Cara kerja". Bagian yang menyala mengikuti
 * tahap alur (0–4): issue → branch → commit + PR → revisi review → merge.
 * Branch "tergambar" memakai stroke-dashoffset dengan pathLength="1".
 */

// Seberapa panjang branch yang tergambar pada tiap tahap (0 = belum, 1 = sampai merge).
const BRANCH_PROGRESS = [0, 0.2, 0.56, 0.76, 1];

const BRANCH_PATH = 'M96 110 C118 110 116 52 146 52 H284 C314 52 312 110 334 110';

/** Commit di branch: posisi x dan tahap saat commit itu muncul. */
const COMMITS = [
  { x: 178, stage: 2 },
  { x: 222, stage: 2 },
  { x: 266, stage: 3 },
];

export default function GitGraph({ stage }: { stage: number }) {
  const on = (s: number) => stage >= s;
  const nodeFill = (s: number) => (on(s) ? 'var(--color-brand-600)' : '#fff');
  const nodeStroke = (s: number) => (on(s) ? 'var(--color-brand-600)' : '#cbd5e1');
  const t = { transition: 'fill .35s, stroke .35s, opacity .35s' };

  return (
    <svg viewBox="0 0 420 150" className="h-auto w-full font-sans" role="img" aria-label={`Grafik git, tahap ${stage + 1} dari 5`}>
      {/* Garis main */}
      <line x1="20" y1="110" x2="400" y2="110" stroke="#cbd5e1" strokeWidth="3" strokeLinecap="round" />
      <text x="400" y="134" fontSize="10" textAnchor="end" fill="#64748b" fontFamily="JetBrains Mono, monospace">main</text>
      {[40, 380].map((x) => (
        <circle key={x} cx={x} cy="110" r="5" fill="#fff" stroke="#cbd5e1" strokeWidth="2.5" />
      ))}

      {/* Issue #38 */}
      <g style={t}>
        <rect x="46" y="126" width="34" height="16" rx="8" fill={on(0) ? 'var(--color-brand-50)' : '#fff'} stroke={nodeStroke(0)} />
        <text x="63" y="137.5" fontSize="9.5" fontWeight="700" textAnchor="middle" fill={on(0) ? 'var(--color-brand-700)' : '#94a3b8'}>#38</text>
        <circle cx="96" cy="110" r="6.5" fill={nodeFill(0)} stroke={nodeStroke(0)} strokeWidth="2.5" style={t} />
      </g>

      {/* Branch: jalur abu-abu sebagai bayangan, jalur brand yang tergambar */}
      <path d={BRANCH_PATH} fill="none" stroke="#e2e8f0" strokeWidth="3" strokeDasharray="3 6" strokeLinecap="round" />
      <path
        d={BRANCH_PATH}
        pathLength={1}
        fill="none"
        stroke="var(--color-brand-500)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray="1"
        strokeDashoffset={1 - BRANCH_PROGRESS[stage]}
        style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.6,0,.2,1)' }}
      />
      <text x="146" y="38" fontSize="10" fill={on(1) ? 'var(--color-brand-700)' : '#cbd5e1'} fontFamily="JetBrains Mono, monospace" style={t}>
        fix/dark-mode
      </text>

      {COMMITS.map((c) => (
        <circle key={c.x} cx={c.x} cy="52" r="6" fill={nodeFill(c.stage)} stroke={nodeStroke(c.stage)} strokeWidth="2.5" style={t} />
      ))}

      {/* Komentar review muncul di commit revisi */}
      <g style={{ ...t, opacity: on(3) ? 1 : 0 }}>
        <rect x="252" y="14" width="30" height="20" rx="6" fill="#fff" stroke="var(--color-brand-500)" strokeWidth="1.5" />
        <path d="M262 34 l4 6 4-6" fill="#fff" stroke="var(--color-brand-500)" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="261" cy="24" r="1.6" fill="var(--color-brand-600)" />
        <circle cx="267" cy="24" r="1.6" fill="var(--color-brand-600)" />
        <circle cx="273" cy="24" r="1.6" fill="var(--color-brand-600)" />
      </g>

      {/* Titik merge */}
      <circle cx="334" cy="110" r={on(4) ? 9 : 6.5} fill={nodeFill(4)} stroke={nodeStroke(4)} strokeWidth="2.5" style={{ ...t, transition: 'r .35s, fill .35s, stroke .35s' }} />
      <path d="m329.5 110 3 3 6-6" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ ...t, opacity: on(4) ? 1 : 0 }} />
    </svg>
  );
}
