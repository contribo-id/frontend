/**
 * Model murni "mesin portofolio". Semua gerakan bagian mesin DAN angka di readout
 * berasal dari state ini, jadi gambar dan angka tidak pernah berbeda.
 *
 * Aturan yang dimodelkan (dari docs/01-PRD.md dan docs/05-API-CONTRACT.md):
 * - Maksimal 2 klaim issue aktif per orang.
 * - PR direview maintainer; PR yang cuma mengubah spasi/typo tidak dihitung.
 * - PR bermakna diberi label contribo:valid, lalu masuk profil portofolio.
 */

export const MAX_CLAIMS = 2;

/** Kecepatan sabuk (satuan dunia per detik) dan jarak garis sabuk. */
export const BELT_SPEED = 2.8;
export const STRIPE_GAP = 0.7;

/** Posisi penting di sepanjang sabuk (sumbu x) dan di tempat sampah/baki. */
export const POS = {
  spawnX: 1.4,
  scanX: 4.8,
  gateX: 8.4,
  pressX: 11.8,
  trayX: 14.0,
  beltY: 1.5,
  beltTopZ: 0.75,
  binY: 4.2,
  binTopZ: 0.38,
  cardHeight: 0.14,
} as const;

export type PrKind = 'meaningful' | 'whitespace';
type Phase = 'toScan' | 'scan' | 'toGate' | 'push' | 'fall' | 'toPress' | 'stamp' | 'toTray';

export interface Token {
  kind: PrKind;
  phase: Phase;
  x: number;
  y: number;
  z: number;
  /** Waktu yang sudah berjalan di fase sekarang (detik). */
  t: number;
  stamped: boolean;
}

export interface MachineState {
  claims: number;
  verified: number;
  rejected: number;
  token: Token | null;
  /** 0 = pendorong masuk, 1 = keluar penuh. */
  pusher: number;
  /** 0 = stempel di atas, 1 = menekan kartu. */
  piston: number;
  beltOffset: number;
  scan: 'off' | 'pass' | 'fail';
}

export const initialMachine = (): MachineState => ({
  claims: 0,
  verified: 0,
  rejected: 0,
  token: null,
  pusher: 0,
  piston: 0,
  beltOffset: 0,
  scan: 'off',
});

export const canClaim = (m: MachineState) => m.claims < MAX_CLAIMS;
export const canSubmit = (m: MachineState) => m.claims > 0 && m.token === null;

export function claim(m: MachineState): MachineState {
  return canClaim(m) ? { ...m, claims: m.claims + 1 } : m;
}

/** Kirim PR: memakai satu klaim. `instant` dipakai saat gerakan minimal diminta. */
export function submit(m: MachineState, kind: PrKind, instant: boolean): MachineState {
  if (!canSubmit(m)) return m;
  if (instant) {
    return kind === 'meaningful'
      ? { ...m, claims: m.claims - 1, verified: m.verified + 1 }
      : { ...m, claims: m.claims - 1, rejected: m.rejected + 1 };
  }
  return {
    ...m,
    claims: m.claims - 1,
    token: { kind, phase: 'toScan', x: POS.spawnX, y: POS.beltY, z: POS.beltTopZ, t: 0, stamped: false },
  };
}

/** Tinggi puncak tumpukan kartu pada baki portofolio / tempat sampah. */
export const trayStackZ = (count: number) => POS.beltTopZ + Math.min(count, 8) * POS.cardHeight;
export const binStackZ = (count: number) => POS.binTopZ + Math.min(count, 6) * POS.cardHeight;

const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

/** Majukan simulasi sebesar `dt` detik. Mengubah `m` di tempat (dipanggil tiap frame). */
export function step(m: MachineState, dt: number): void {
  const tok = m.token;
  if (!tok || tok.phase !== 'push') m.pusher = Math.max(0, m.pusher - dt * 2.5);
  if (!tok) {
    m.scan = 'off';
    return;
  }

  let beltMoving = false;
  const moveTo = (target: number) => {
    beltMoving = true;
    tok.x = Math.min(target, tok.x + BELT_SPEED * dt);
    return tok.x >= target;
  };
  const enter = (phase: Phase) => {
    tok.phase = phase;
    tok.t = 0;
  };
  tok.t += dt;

  switch (tok.phase) {
    case 'toScan':
      if (moveTo(POS.scanX)) enter('scan');
      break;
    case 'scan':
      m.scan = tok.kind === 'meaningful' ? 'pass' : 'fail';
      if (tok.t > 0.9) {
        m.scan = 'off';
        enter(tok.kind === 'meaningful' ? 'toPress' : 'toGate');
      }
      break;
    case 'toGate':
      if (moveTo(POS.gateX)) enter('push');
      break;
    case 'push': {
      const k = Math.min(1, tok.t / 0.5);
      m.pusher = ease(k);
      tok.x = POS.gateX;
      tok.y = POS.beltY + 1.05 * m.pusher;
      // Mulai turun sedikit saat tepi kartu sudah melewati ujung sabuk (y > 2.4).
      tok.z = tok.y > 2.4 ? POS.beltTopZ - (tok.y - 2.4) * 0.32 : POS.beltTopZ;
      if (k >= 1) enter('fall');
      break;
    }
    case 'fall': {
      const k = Math.min(1, tok.t / 0.45);
      const startY = POS.beltY + 1.05;
      const startZ = POS.beltTopZ - (startY - 2.4) * 0.32;
      tok.x = POS.gateX;
      tok.y = startY + (POS.binY - startY) * k;
      tok.z = startZ + (binStackZ(m.rejected) - startZ) * k;
      if (k >= 1) {
        m.rejected += 1;
        m.token = null;
      }
      break;
    }
    case 'toPress':
      if (moveTo(POS.pressX)) enter('stamp');
      break;
    case 'stamp': {
      const k = Math.min(1, tok.t / 0.8);
      m.piston = Math.sin(Math.PI * k);
      if (k > 0.5) tok.stamped = true;
      if (k >= 1) {
        m.piston = 0;
        enter('toTray');
      }
      break;
    }
    case 'toTray': {
      const arrived = moveTo(POS.trayX);
      const onTray = Math.min(1, Math.max(0, (tok.x - (POS.trayX - 0.9)) / 0.9));
      tok.z = POS.beltTopZ + (trayStackZ(m.verified) - POS.beltTopZ) * onTray;
      if (arrived) {
        m.verified += 1;
        m.token = null;
      }
      break;
    }
  }

  if (beltMoving) m.beltOffset = (m.beltOffset + BELT_SPEED * dt) % STRIPE_GAP;
}

/** Teks status untuk readout, diturunkan dari fase kartu yang sedang diproses. */
export function statusText(m: MachineState): string {
  const tok = m.token;
  if (!tok) return m.claims > 0 ? 'Siap menerima PR' : 'Klaim issue dulu';
  switch (tok.phase) {
    case 'toScan':
    case 'scan':
      return 'Direview maintainer…';
    case 'toGate':
    case 'push':
    case 'fall':
      return 'Ditolak: cuma ganti spasi';
    case 'toPress':
    case 'stamp':
      return 'Diberi label contribo:valid';
    default:
      return 'Masuk portofolio';
  }
}
