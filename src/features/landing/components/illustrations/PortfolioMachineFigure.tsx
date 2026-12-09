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

/** Titik jangkar label bernomor untuk tiap bagian. */
const CALLOUTS: { part: MachinePart; n: number; at: Vec3 }[] = [
  { part: 'claim', n: 1, at: [1.4, -0.9, 2.2] },
  { part: 'review', n: 2, at: [5, 1.3, 3.45] },
  { part: 'reject', n: 3, at: [POS.gateX, -0.5, 1.2] },
  { part: 'stamp', n: 4, at: [POS.pressX - 0.05, -0.2, 3.65] },
  { part: 'portfolio', n: 5, at: [12.8, 1.5, 0.75] },
];

function Card({ token }: { token: Pick<Token, 'x' | 'y' | 'z' | 'kind' | 'stamped'> }) {
  const material = token.stamped ? 'brand' : token.kind === 'whitespace' ? 'amber' : 'card';
  return <Box x={token.x - 0.45} y={token.y - 0.45} z={token.z} w={0.9} d={0.9} h={0.12} material={material} />;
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
  const stripes = Array.from({ length: 16 }, (_, i) => 0.3 + ((i * STRIPE_GAP + m.beltOffset) % 10.9));
  const pistonBottom = 2.0 - m.piston * (2.0 - (POS.beltTopZ + 0.12));
  const rodReach = 0.15 + m.pusher * 1.88;
  // Posisi stasiun penolak dan stempel diambil dari model, satu sumber kebenaran.
  const gx = POS.gateX;
  const px = POS.pressX;
  const lamp = (on: boolean) => (on ? '#10b981' : '#cbd5e1');
  const [lamp1x, lamp1y] = iso([0.95, 0, 1.55]);
  const [lamp2x, lamp2y] = iso([1.85, 0, 1.55]);

  return (
    <svg viewBox="-130 -150 480 390" className="h-auto w-full select-none font-sans" role="img" aria-labelledby="machine-title">
      <title id="machine-title">
        Mesin portofolio: kartu PR melewati review, PR yang cuma ganti spasi didorong ke tempat sampah, PR bermakna distempel contribo:valid lalu ditumpuk di baki portofolio.
      </title>

      {/* Bayangan lantai */}
      <polygon points={points([-0.4, -2.2, 0], [13.6, -2.2, 0], [13.6, 5.2, 0], [-0.4, 5.2, 0])} fill="#f4f3ef" />

      {/* 1. Rak klaim (di belakang sabuk) */}
      <Part part="claim" label="Rak klaim issue, maksimal 2 slot" onHighlight={onHighlight}>
        <Box x={0.4} y={-1.8} z={0} w={2} d={1.8} h={2.2} material="steel" highlighted={hl('claim')} />
        <circle cx={lamp1x} cy={lamp1y} r="5" fill={lamp(m.claims >= 1)} stroke="#15171f" strokeWidth="0.8" />
        <circle cx={lamp2x} cy={lamp2y} r="5" fill={lamp(m.claims >= 2)} stroke="#15171f" strokeWidth="0.8" />
      </Part>

      {/* Bagian belakang: rumah pendorong, tiang stempel, tiang gantry belakang */}
      <Part part="reject" label="Pendorong penolak" onHighlight={onHighlight}>
        <Box x={gx - 0.4} y={-1} z={0} w={0.8} d={1} h={1.2} material="steel" highlighted={hl('reject')} />
      </Part>
      <Part part="stamp" label="Tiang stempel" onHighlight={onHighlight}>
        <Box x={px - 0.45} y={-1.2} z={0} w={0.8} d={1.2} h={3.2} material="steel" highlighted={hl('stamp')} />
      </Part>
      <Box x={4.6} y={-0.3} z={0} w={0.8} d={0.3} h={3.05} material="steel" highlighted={hl('review')} />

      {/* Pelat dasar, sabuk, baki portofolio */}
      <Box x={0} y={0} z={0} w={13} d={3} h={0.6} material="base" />
      <Box x={0.3} y={0.6} z={0.6} w={10.9} d={1.8} h={0.15} material="belt" />
      {stripes.map((sx, i) => {
        const [x1, y1] = iso([sx, 0.62, POS.beltTopZ]);
        const [x2, y2] = iso([sx, 2.38, POS.beltTopZ]);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#454a5c" strokeWidth="1" />;
      })}
      <Part part="portfolio" label="Baki portofolio" onHighlight={onHighlight}>
        <Box x={11.2} y={0.4} z={0.6} w={1.6} d={2.2} h={0.15} material="steel" highlighted={hl('portfolio')} />
      </Part>

      {/* Lengan pendorong (di belakang kartu) */}
      <Box x={gx - 0.15} y={0} z={0.8} w={0.3} d={rodReach} h={0.16} material="steel" />
      <Box x={gx - 0.45} y={rodReach} z={0.76} w={0.9} d={0.12} h={0.32} material="belt" highlighted={hl('reject')} />

      {/* Seluncuran dan tempat sampah PR yang ditolak */}
      <polygon points={points([gx - 0.45, 2.4, 0.75], [gx + 0.45, 2.4, 0.75], [gx + 0.45, 3.4, 0.5], [gx - 0.45, 3.4, 0.5])} fill="#d7dae2" stroke="#15171f" strokeWidth="0.8" strokeLinejoin="round" />
      <Part part="reject" label="Tempat PR yang ditolak" onHighlight={onHighlight}>
        <Box x={gx - 0.7} y={3.4} z={0} w={1.4} d={1.4} h={0.5} material="steel" highlighted={hl('reject')} />
      </Part>

      {/* Tumpukan hasil */}
      {Array.from({ length: Math.min(m.rejected, 6) }, (_, i) => (
        <Card key={`r${i}`} token={{ x: POS.gateX, y: POS.binY, z: POS.binTopZ + i * POS.cardHeight, kind: 'whitespace', stamped: false }} />
      ))}
      {Array.from({ length: Math.min(m.verified, 8) }, (_, i) => (
        <Card key={`v${i}`} token={{ x: POS.trayX, y: POS.beltY, z: POS.beltTopZ + i * POS.cardHeight, kind: 'meaningful', stamped: true }} />
      ))}

      {/* Kartu PR yang sedang diproses */}
      {m.token && <Card token={m.token} />}

      {/* 2. Gantry review: sinar, palang atas, lensa, tiang depan */}
      {m.scan !== 'off' && (
        <polygon
          points={points([4.75, 1.75, 2.7], [5.25, 1.25, 2.7], [5.6, 1, 0.77], [4.4, 2, 0.77])}
          fill={m.scan === 'pass' ? '#10b981' : '#ef4444'}
          opacity="0.28"
        />
      )}
      <Part part="review" label="Gantry review maintainer" onHighlight={onHighlight}>
        <Box x={4.6} y={-0.3} z={3.05} w={0.8} d={3.6} h={0.4} material="steel" highlighted={hl('review')} />
        <Box x={4.75} y={1.25} z={2.7} w={0.5} d={0.5} h={0.35} material={m.scan === 'off' ? 'belt' : 'brand'} />
        <Box x={4.6} y={3} z={0} w={0.8} d={0.3} h={3.05} material="steel" highlighted={hl('review')} />
      </Part>

      {/* 4. Lengan dan kepala stempel contribo:valid */}
      <Part part="stamp" label="Stempel contribo:valid" onHighlight={onHighlight}>
        <Box x={px - 0.45} y={-1.2} z={3.2} w={0.8} d={3.1} h={0.45} material="steel" highlighted={hl('stamp')} />
        <Box x={px - 0.15} y={1.35} z={pistonBottom + 0.22} w={0.3} d={0.3} h={3.2 - (pistonBottom + 0.22)} material="steel" />
        <Box x={px - 0.3} y={1.2} z={pistonBottom} w={0.6} d={0.6} h={0.22} material="brand" highlighted={hl('stamp')} />
      </Part>

      {/* Label bernomor */}
      {CALLOUTS.map(({ part, n, at }) => {
        const [x, y] = iso(at);
        const on = hl(part);
        return (
          <g key={part} aria-hidden="true" style={{ transition: 'opacity .2s' }} opacity={highlighted && !on ? 0.35 : 1}>
            <line x1={x} y1={y} x2={x} y2={y - 22} stroke={on ? '#5b50e6' : '#15171f'} strokeWidth="1" />
            <circle cx={x} cy={y} r="2.2" fill={on ? '#5b50e6' : '#15171f'} />
            <circle cx={x} cy={y - 31} r="9" fill={on ? '#5b50e6' : '#15171f'} />
            <text x={x} y={y - 27.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="#fff">{n}</text>
          </g>
        );
      })}
    </svg>
  );
}
