/**
 * Kamera isometrik kecil untuk figur mesin.
 *
 * Koordinat dunia: x ke kanan-bawah layar, y ke kiri-bawah, z ke atas (satuan bebas).
 * Kamera melihat dari atas-depan, jadi dari setiap balok yang terlihat hanya tiga sisi:
 * atas (paling terang), sisi y+d (sedang), dan sisi x+w (paling gelap).
 * Urutan gambar diatur manual oleh pemanggil: yang di belakang digambar lebih dulu.
 */

/** Ukuran satu satuan dunia dalam piksel SVG. */
const UNIT = 26;
const COS30 = 0.866;

export type Vec3 = [x: number, y: number, z: number];

export function iso([x, y, z]: Vec3): [number, number] {
  return [(x - y) * UNIT * COS30, (x + y) * UNIT * 0.5 - z * UNIT];
}

/** Daftar titik dunia → atribut `points` untuk <polygon>. */
export function points(...vs: Vec3[]): string {
  return vs.map((v) => iso(v).map((n) => n.toFixed(1)).join(',')).join(' ');
}

/** Bahan: warna tiga sisi balok (atas, kiri, kanan). */
export const MATERIALS = {
  base: { top: '#fbfaf7', left: '#ebe9e3', right: '#dcd9d1' },
  steel: { top: '#f1f2f5', left: '#d7dae2', right: '#bcc1cc' },
  belt: { top: '#2b2e3a', left: '#1d2029', right: '#15171f' },
  brand: { top: '#a29bf8', left: '#5b50e6', right: '#4a3fd4' },
  card: { top: '#ffffff', left: '#e4e3df', right: '#cfccc4' },
  amber: { top: '#fde68a', left: '#f2b53a', right: '#d9961a' },
} as const;

export type Material = keyof typeof MATERIALS;

const INK = '#15171f';
const HIGHLIGHT = '#5b50e6';

interface BoxProps {
  x: number;
  y: number;
  z: number;
  /** Lebar (sumbu x), kedalaman (sumbu y), tinggi (sumbu z). */
  w: number;
  d: number;
  h: number;
  material: Material;
  /** Diberi garis tepi warna brand saat bagian ini sedang disorot. */
  highlighted?: boolean;
}

/** Balok padat berbayang tiga nada dengan garis tepi tinta. */
export function Box({ x, y, z, w, d, h, material, highlighted = false }: BoxProps) {
  const m = MATERIALS[material];
  return (
    <g stroke={highlighted ? HIGHLIGHT : INK} strokeWidth={highlighted ? 1.5 : 0.8} strokeLinejoin="round">
      <polygon points={points([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h])} fill={m.left} />
      <polygon points={points([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h])} fill={m.right} />
      <polygon points={points([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h])} fill={m.top} />
    </g>
  );
}
