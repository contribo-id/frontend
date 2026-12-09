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
  base: { top: '#fcfbf9', left: '#eeece6', right: '#dfdcd3' },
  steel: { top: '#f4f5f8', left: '#dfe3ec', right: '#c4cad8' },
  darkSteel: { top: '#474d61', left: '#343949', right: '#232734' },
  belt: { top: '#2b2f3d', left: '#1e212c', right: '#15171f' },
  brand: { top: '#a7a0fa', left: '#5b50e6', right: '#483dc9' },
  brandSoft: { top: '#f0f0ff', left: '#dfe0fe', right: '#c7c5fa' },
  card: { top: '#ffffff', left: '#eae9e4', right: '#d5d2ca' },
  amber: { top: '#fde68a', left: '#f5b83d', right: '#d9961a' },
  amberSoft: { top: '#fef9e7', left: '#fde9b2', right: '#f6d57a' },
} as const;

export type Material = keyof typeof MATERIALS;

const INK = '#232635';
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
    <g stroke={highlighted ? HIGHLIGHT : INK} strokeWidth={highlighted ? 1.4 : 0.75} strokeLinejoin="round">
      <polygon points={points([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h])} fill={m.left} />
      <polygon points={points([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h])} fill={m.right} />
      <polygon points={points([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h])} fill={m.top} />
    </g>
  );
}
