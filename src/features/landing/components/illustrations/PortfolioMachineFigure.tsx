/**
 * Figur isometrik "mesin portofolio": kartu PR berjalan di sabuk, direview,
 * ditolak bila cuma ganti spasi, distempel contribo:valid, lalu ditumpuk di baki portofolio.
 * Komponen ini hanya menggambar; semua posisi datang dari MachineState (machineModel.ts).
 */
import type { ReactNode } from 'react';
import { Box, iso, points, type Vec3 } from './isometric';
import { POS, STRIPE_GAP, type MachineState, type Token } from './machineModel';

export type MachinePart = 'claim' | 'review' | 'reject' | 'stamp' | 'portfolio';

interface Props {
  state: MachineState;
  highlighted: MachinePart | null;
  onHighlight: (part: MachinePart | null) => void;
}

/** Titik jangkar label bernomor untuk tiap bagian (diposisikan agar tidak menimpa mesin). */
const CALLOUTS: { part: MachinePart; n: number; at: Vec3; lift?: number }[] = [
  { part: 'claim', n: 1, at: [1.4, -0.75, 2.08], lift: 24 },
  { part: 'review', n: 2, at: [POS.scanX, 2.4, 3.15], lift: 24 },
  { part: 'reject', n: 3, at: [POS.gateX, -0.6, 1.38], lift: 26 },
  { part: 'stamp', n: 4, at: [POS.pressX, -0.4, 3.35], lift: 24 },
  { part: 'portfolio', n: 5, at: [14.8, 1.5, 0.75], lift: 36 },
];

/** Kartu PR isometrik dengan penanda visual singkat di permukaan atasnya. */
function Card({ token }: { token: Pick<Token, 'x' | 'y' | 'z' | 'kind' | 'stamped'> }) {
  const material = token.stamped ? 'brand' : token.kind === 'whitespace' ? 'amber' : 'card';
  const topZ = token.z + 0.12;
  const { x, y } = token;

  return (
    <g>
      <Box x={x - 0.44} y={y - 0.44} z={token.z} w={0.88} d={0.88} h={0.12} material={material} />
      {token.stamped ? (
        /* Tanda centang putih kecil untuk PR yang sudah distempel contribo:valid */
        <polyline
          points={points([x - 0.2, y + 0.02, topZ], [x - 0.04, y + 0.18, topZ], [x + 0.22, y - 0.14, topZ])}
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : token.kind === 'whitespace' ? (
        /* Garis putus-putus samar untuk PR yang cuma ganti spasi */
        <g stroke="#92400e" strokeWidth="1.1" strokeLinecap="round" opacity="0.65">
          <line x1={iso([x - 0.22, y - 0.1, topZ])[0]} y1={iso([x - 0.22, y - 0.1, topZ])[1]} x2={iso([x + 0.2, y - 0.1, topZ])[0]} y2={iso([x + 0.2, y - 0.1, topZ])[1]} strokeDasharray="2 2.5" />
          <line x1={iso([x - 0.22, y + 0.12, topZ])[0]} y1={iso([x - 0.22, y + 0.12, topZ])[1]} x2={iso([x + 0.1, y + 0.12, topZ])[0]} y2={iso([x + 0.1, y + 0.12, topZ])[1]} strokeDasharray="2 2.5" />
        </g>
      ) : (
        /* Dua baris kode rapi untuk PR bermakna sebelum distempel */
        <g stroke="#94a3b8" strokeWidth="1.2" strokeLinecap="round">
          <line x1={iso([x - 0.24, y - 0.1, topZ])[0]} y1={iso([x - 0.24, y - 0.1, topZ])[1]} x2={iso([x + 0.22, y - 0.1, topZ])[0]} y2={iso([x + 0.22, y - 0.1, topZ])[1]} />
          <line x1={iso([x - 0.24, y + 0.12, topZ])[0]} y1={iso([x - 0.24, y + 0.12, topZ])[1]} x2={iso([x + 0.12, y + 0.12, topZ])[0]} y2={iso([x + 0.12, y + 0.12, topZ])[1]} />
        </g>
      )}
    </g>
  );
}

/**
 * Pembungkus bagian yang bisa disorot dengan pointer maupun keyboard (Tab).
 * Didefinisikan di luar komponen figur supaya tidak dipasang ulang setiap frame
 * (yang akan membuat fokus keyboard hilang).
 */
function Part({ part, label, onHighlight, children }: { part: MachinePart; label: string; onHighlight: Props['onHighlight']; children: ReactNode }) {
  return (
    <g
      tabIndex={0}
      role="button"
      aria-label={label}
      className="cursor-help outline-none"
      onPointerEnter={() => onHighlight(part)}
      onPointerLeave={() => onHighlight(null)}
      onFocus={() => onHighlight(part)}
      onBlur={() => onHighlight(null)}
    >
      {children}
    </g>
  );
}

export default function PortfolioMachineFigure({ state: m, highlighted, onHighlight }: Props) {
  const hl = (part: MachinePart) => highlighted === part;

  // Garis melintang di sabuk yang ikut bergerak bersama kartu.
  const stripes = Array.from({ length: 18 }, (_, i) => 0.45 + ((i * STRIPE_GAP + m.beltOffset) % 12.4));
  const pistonBottom = 2.02 - m.piston * (2.02 - (POS.beltTopZ + 0.13));
  const rodReach = 0.2 + m.pusher * 1.85;

  // Posisi stasiun diambil dari model (satu sumber kebenaran).
  const sx = POS.scanX;
  const gx = POS.gateX;
  const px = POS.pressX;

  const lampColor = (on: boolean) => (on ? '#10b981' : '#cbd5e1');
  const scanColor = m.scan === 'pass' ? '#10b981' : m.scan === 'fail' ? '#ef4444' : '#64748b';
  const [lamp1x, lamp1y] = iso([0.95, 0, 1.35]);
  const [lamp2x, lamp2y] = iso([1.85, 0, 1.35]);

  return (
    <svg viewBox="-145 -115 560 405" className="h-auto w-full select-none font-sans" role="img" aria-labelledby="machine-title">
      <title id="machine-title">
        Mesin portofolio: kartu PR melewati review, PR yang cuma ganti spasi didorong ke tempat sampah, PR bermakna distempel contribo:valid lalu ditumpuk di baki portofolio.
      </title>

      {/* Alas lantai isometrik + grid teknis halus */}
      <g aria-hidden="true">
        <polygon
          points={points([-0.6, -2.1, 0], [15.8, -2.1, 0], [15.8, 5.4, 0], [-0.6, 5.4, 0])}
          fill="#f7f6f2"
          stroke="#e7e5df"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
        {[2.5, 6, 9.5, 13].map((gxLine) => {
          const [x1, y1] = iso([gxLine, -2.1, 0]);
          const [x2, y2] = iso([gxLine, 5.4, 0]);
          return <line key={`gx-${gxLine}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#eceae4" strokeWidth="0.8" />;
        })}
        {[0, 3].map((gyLine) => {
          const [x1, y1] = iso([-0.6, gyLine, 0]);
          const [x2, y2] = iso([15.8, gyLine, 0]);
          return <line key={`gy-${gyLine}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#eceae4" strokeWidth="0.8" />;
        })}
      </g>

      {/* =====================================================================
          LAPISAN BELAKANG (di balik sabuk: y <= 0)
         ===================================================================== */}

      {/* 1. Rak klaim (di belakang awal sabuk) */}
      <Part part="claim" label="Rak klaim issue, maksimal 2 slot" onHighlight={onHighlight}>
        <Box x={0.4} y={-1.5} z={0} w={2.0} d={1.5} h={1.96} material="steel" highlighted={hl('claim')} />
        <Box x={0.55} y={-1.35} z={1.96} w={1.7} d={1.2} h={0.12} material="brandSoft" highlighted={hl('claim')} />
        {/* Panel indikator slot klaim di sisi depan (y = 0) */}
        <polygon
          points={points([0.6, 0, 1.05], [2.2, 0, 1.05], [2.2, 0, 1.65], [0.6, 0, 1.65])}
          fill="#232734"
          stroke="#15171f"
          strokeWidth="0.7"
        />
        {m.claims >= 1 && <circle cx={lamp1x} cy={lamp1y} r="7.5" fill="#10b981" opacity="0.22" />}
        <circle cx={lamp1x} cy={lamp1y} r="4.2" fill={lampColor(m.claims >= 1)} stroke="#15171f" strokeWidth="0.8" />
        {m.claims >= 2 && <circle cx={lamp2x} cy={lamp2y} r="7.5" fill="#10b981" opacity="0.22" />}
        <circle cx={lamp2x} cy={lamp2y} r="4.2" fill={lampColor(m.claims >= 2)} stroke="#15171f" strokeWidth="0.8" />
      </Part>

      {/* 2a. Tiang belakang Gantry review */}
      <Part part="review" label="Tiang belakang gantry review" onHighlight={onHighlight}>
        <Box x={sx - 0.35} y={-0.35} z={0} w={0.7} d={0.45} h={2.75} material="steel" highlighted={hl('review')} />
      </Part>

      {/* 3a. Rumah pendorong penolak (di belakang sabuk) */}
      <Part part="reject" label="Pendorong penolak" onHighlight={onHighlight}>
        <Box x={gx - 0.55} y={-1.15} z={0} w={1.1} d={1.15} h={1.28} material="steel" highlighted={hl('reject')} />
        <Box x={gx - 0.45} y={-1.05} z={1.28} w={0.9} d={0.95} h={0.1} material="amberSoft" highlighted={hl('reject')} />
      </Part>

      {/* 4a. Tiang belakang Stempel contribo:valid */}
      <Part part="stamp" label="Tiang stempel" onHighlight={onHighlight}>
        <Box x={px - 0.4} y={-1.25} z={0} w={0.8} d={1.1} h={2.9} material="steel" highlighted={hl('stamp')} />
      </Part>

      {/* =====================================================================
          LAPISAN TENGAH: Pelat dasar, sabuk konveyor, rel, dan baki portofolio
         ===================================================================== */}

      {/* Pelat dasar utama */}
      <Box x={0} y={0} z={0} w={15.2} d={3.0} h={0.6} material="base" />

      {/* Rel belakang sabuk (terpotong di stasiun pendorong agar lengan pendorong lewat rapi) */}
      <Box x={0.4} y={0.44} z={0.6} w={gx - 0.95 - 0.4} d={0.14} h={0.2} material="steel" />
      <Box x={gx + 0.55} y={0.44} z={0.6} w={12.9 - (gx + 0.55)} d={0.14} h={0.2} material="steel" />

      {/* Sabuk konveyor */}
      <Box x={0.4} y={0.6} z={0.6} w={12.5} d={1.8} h={0.15} material="belt" />
      {stripes.map((stripeX, i) => {
        const [x1, y1] = iso([stripeX, 0.65, POS.beltTopZ]);
        const [x2, y2] = iso([stripeX, 2.35, POS.beltTopZ]);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#43485c" strokeWidth="1" />;
      })}

      {/* 5. Baki portofolio (terintegrasi rapi di ujung sabuk) */}
      <Part part="portfolio" label="Baki portofolio" onHighlight={onHighlight}>
        <Box x={13.1} y={0.4} z={0.6} w={1.8} d={2.2} h={0.15} material="brandSoft" highlighted={hl('portfolio')} />
        {/* Garis bingkai tipis di permukaan baki */}
        <polygon
          points={points([13.32, 0.62, 0.755], [14.68, 0.62, 0.755], [14.68, 2.38, 0.755], [13.32, 2.38, 0.755])}
          fill="none"
          stroke="#5b50e6"
          strokeWidth="0.9"
          strokeDasharray="3 2.5"
          opacity="0.55"
        />
      </Part>

      {/* Lengan pendorong penolak (di belakang kartu yang sedang lewat) */}
      <Box x={gx - 0.14} y={0} z={0.82} w={0.28} d={rodReach} h={0.16} material="steel" />
      <Box x={gx - 0.45} y={rodReach} z={0.77} w={0.9} d={0.14} h={0.32} material="amber" highlighted={hl('reject')} />

      {/* =====================================================================
          LAPISAN DEPAN SABUK: Rel depan, seluncuran penolak, dan tempat sampah
         ===================================================================== */}

      {/* Rel depan sabuk (terpotong di stasiun penolak untuk seluncuran) */}
      <Box x={0.4} y={2.42} z={0.6} w={gx - 0.52 - 0.4} d={0.14} h={0.2} material="steel" />
      <Box x={gx + 0.52} y={2.42} z={0.6} w={12.9 - (gx + 0.52)} d={0.14} h={0.2} material="steel" />

      {/* 3b. Seluncuran dan baki penampung PR yang ditolak */}
      <Part part="reject" label="Tempat PR yang ditolak" onHighlight={onHighlight}>
        {/* Bidang seluncuran miring dari tepi sabuk ke baki penolak */}
        <polygon
          points={points([gx - 0.48, 2.4, 0.75], [gx + 0.48, 2.4, 0.75], [gx + 0.48, 3.45, 0.38], [gx - 0.48, 3.45, 0.38])}
          fill="#e2e5ee"
          stroke={hl('reject') ? '#5b50e6' : '#232635'}
          strokeWidth={hl('reject') ? 1.3 : 0.75}
          strokeLinejoin="round"
        />
        {/* Tepi samping seluncuran (agar terlihat memiliki ketebalan) */}
        <polygon
          points={points([gx + 0.48, 2.4, 0.75], [gx + 0.48, 3.45, 0.38], [gx + 0.48, 3.45, 0.24], [gx + 0.48, 2.4, 0.6])}
          fill="#c4cad8"
          stroke={hl('reject') ? '#5b50e6' : '#232635'}
          strokeWidth={hl('reject') ? 1.2 : 0.75}
          strokeLinejoin="round"
        />
        {/* Baki penampung PR yang ditolak */}
        <Box x={gx - 0.75} y={3.45} z={0} w={1.5} d={1.5} h={0.38} material="amberSoft" highlighted={hl('reject')} />
        <polygon
          points={points([gx - 0.56, 3.64, 0.385], [gx + 0.56, 3.64, 0.385], [gx + 0.56, 4.76, 0.385], [gx - 0.56, 4.76, 0.385])}
          fill="none"
          stroke="#d97706"
          strokeWidth="0.9"
          strokeDasharray="3 2.5"
          opacity="0.55"
        />
      </Part>

      {/* =====================================================================
          KARTU-KARTU PR (tumpukan hasil + kartu yang sedang diproses)
         ===================================================================== */}

      {/* Tumpukan PR yang ditolak */}
      {Array.from({ length: Math.min(m.rejected, 6) }, (_, i) => (
        <Card key={`r${i}`} token={{ x: POS.gateX, y: POS.binY, z: POS.binTopZ + i * POS.cardHeight, kind: 'whitespace', stamped: false }} />
      ))}

      {/* Tumpukan PR terverifikasi di baki portofolio */}
      {Array.from({ length: Math.min(m.verified, 8) }, (_, i) => (
        <Card key={`v${i}`} token={{ x: POS.trayX, y: POS.beltY, z: POS.beltTopZ + i * POS.cardHeight, kind: 'meaningful', stamped: true }} />
      ))}

      {/* Kartu PR yang sedang berjalan */}
      {m.token && <Card token={m.token} />}

      {/* =====================================================================
          LAPISAN ATAS (melintasi di atas sabuk & kartu — urutan bawah ke atas!)
         ===================================================================== */}

      {/* 2b. Gantry review: sinar scan tepat ke kartu → lensa → tiang depan → palang atas */}
      {m.scan !== 'off' && (
        <g aria-hidden="true">
          {/* Kerucut sinar pemindai simetris dari bawah lensa tepat ke sisi kiri-kanan kartu */}
          <polygon
            points={points(
              [sx - 0.16, 1.66, 2.42],
              [sx + 0.16, 1.34, 2.42],
              [sx + 0.44, 1.06, POS.beltTopZ + 0.12],
              [sx - 0.44, 1.94, POS.beltTopZ + 0.12],
            )}
            fill={scanColor}
            opacity="0.22"
          />
          {/* Bingkai sorotan pas di permukaan atas kartu yang sedang dipindai */}
          <polygon
            points={points(
              [sx - 0.44, 1.06, POS.beltTopZ + 0.13],
              [sx + 0.44, 1.06, POS.beltTopZ + 0.13],
              [sx + 0.44, 1.94, POS.beltTopZ + 0.13],
              [sx - 0.44, 1.94, POS.beltTopZ + 0.13],
            )}
            fill={scanColor}
            fillOpacity="0.16"
            stroke={scanColor}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>
      )}
      <Part part="review" label="Gantry review maintainer" onHighlight={onHighlight}>
        {/* Kepala lensa pemindai di bawah palang */}
        <Box x={sx - 0.28} y={1.18} z={2.42} w={0.56} d={0.64} h={0.33} material={m.scan === 'off' ? 'darkSteel' : 'brand'} />
        {/* Tiang depan gantry (digambar SEBELUM palang atas agar tersambung rapi di bawah palang) */}
        <Box x={sx - 0.35} y={2.9} z={0} w={0.7} d={0.45} h={2.75} material="steel" highlighted={hl('review')} />
        {/* Palang atas gantry (menutup puncak kedua tiang dan lensa) */}
        <Box x={sx - 0.4} y={-0.4} z={2.75} w={0.8} d={3.8} h={0.4} material="steel" highlighted={hl('review')} />
        {/* Strip lampu status review di sisi depan palang atas */}
        <polygon
          points={points([sx - 0.24, 3.4, 2.88], [sx + 0.24, 3.4, 2.88], [sx + 0.24, 3.4, 3.02], [sx - 0.24, 3.4, 3.02])}
          fill={scanColor}
          stroke="#15171f"
          strokeWidth="0.6"
        />
      </Part>

      {/* 4b. Stempel contribo:valid: kepala stempel → batang piston → lengan atas (paling terakhir!) */}
      <Part part="stamp" label="Stempel contribo:valid" onHighlight={onHighlight}>
        {/* Kepala stempel ungu */}
        <Box x={px - 0.34} y={1.16} z={pistonBottom} w={0.68} d={0.68} h={0.24} material="brand" highlighted={hl('stamp')} />
        {/* Batang piston */}
        <Box x={px - 0.14} y={1.36} z={pistonBottom + 0.24} w={0.28} d={0.28} h={Math.max(0.05, 2.9 - (pistonBottom + 0.24))} material="darkSteel" />
        {/* Lengan kantilever atas (menutup puncak tiang belakang & pangkal piston) */}
        <Box x={px - 0.4} y={-1.25} z={2.9} w={0.8} d={3.25} h={0.45} material="steel" highlighted={hl('stamp')} />
        {/* Tutup aksen ungu di ujung lengan stempel */}
        <Box x={px - 0.32} y={1.12} z={3.35} w={0.64} d={0.76} h={0.12} material="brand" highlighted={hl('stamp')} />
      </Part>

      {/* =====================================================================
          LABEL BERNOMOR (1–5)
         ===================================================================== */}
      {CALLOUTS.map(({ part, n, at, lift = 24 }) => {
        const [x, y] = iso(at);
        const on = hl(part);
        return (
          <g key={part} aria-hidden="true" style={{ transition: 'opacity .2s' }} opacity={highlighted && !on ? 0.35 : 1}>
            <line x1={x} y1={y} x2={x} y2={y - lift} stroke={on ? '#5b50e6' : '#232635'} strokeWidth="1" />
            <circle cx={x} cy={y} r="2.3" fill={on ? '#5b50e6' : '#232635'} />
            {on && <circle cx={x} cy={y - lift - 9} r="13" fill="#5b50e6" opacity="0.16" />}
            <circle cx={x} cy={y - lift - 9} r="9.5" fill={on ? '#5b50e6' : '#15171f'} stroke="#ffffff" strokeWidth="1.5" />
            <text x={x} y={y - lift - 5.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{n}</text>
          </g>
        );
      })}
    </svg>
  );
}
