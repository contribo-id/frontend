/**
 * Data CONTOH halaman detail project (belum dari API).
 *
 * Bentuknya mengikuti apa yang dijanjikan kontrak API (docs/05 & openapi.yaml):
 * - GET /api/v1/projects/{slug}        → deskripsi, estimasi jam, tautan, chat, maintainer, jadwal
 * - GET /api/v1/projects/{slug}/issues → daftar issue (good_first_issue, label, status klaim)
 * - GET /api/v1/projects/{slug}/threads + POST threads → tanya-jawab di sidebar
 * Tidak ada angka statistik/testimoni karena belum ada data nyatanya.
 */
import { PROJECTS, type Project } from '../landing/data';

export interface Maintainer {
  login: string;
  name: string;
  /** Kelas warna avatar. */
  color: string;
}

export interface ProjectIssue {
  number: number;
  title: string;
  labels: string[];
  goodFirstIssue: boolean;
  /** Login pengklaim bila sedang diklaim orang lain. */
  claimedBy: string | null;
}

export interface QuestionMessage {
  author: string;
  isMaintainer: boolean;
  text: string;
  /** Waktu relatif, hanya untuk tampilan contoh. */
  time: string;
}

export interface ProjectDetail extends Project {
  description: string[];
  estimatedHours: number;
  maintainers: Maintainer[];
  contributionSteps: string[];
  contributingPath: string | null;
  chat: { platform: 'Discord'; channel: string };
  mentoringHours: string;
  officeHours: string;
  issues: ProjectIssue[];
  questions: QuestionMessage[];
}

/** Langkah awal yang sama untuk semua project; ditambah langkah khusus per project. */
const COMMON_STEPS = [
  'Baca README dan CONTRIBUTING sampai selesai.',
  'Fork repo, lalu clone ke komputermu.',
];

type DetailExtra = Omit<ProjectDetail, keyof Project>;

const DETAILS: Record<string, DetailExtra> = {
  'kantin-kampus': {
    description: [
      'Kantin Kampus adalah aplikasi web untuk melihat menu kantin dan mengambil nomor antrean dari ponsel, supaya mahasiswa tidak perlu menunggu lama di depan konter.',
      'Bagian tampilan sengaja dipecah jadi banyak issue kecil, jadi cocok untuk kamu yang baru pertama kali membuat pull request.',
    ],
    estimatedHours: 6,
    maintainers: [
      { login: 'rafi', name: 'Rafi Pratama', color: 'bg-ink' },
      { login: 'dina', name: 'Dina Lestari', color: 'bg-amber-600' },
    ],
    contributionSteps: [...COMMON_STEPS, 'Jalankan npm install lalu npm run dev.', 'Pilih issue berlabel good first issue, lalu klaim.', 'Buka PR dengan "Closes #nomor" di deskripsi.'],
    contributingPath: 'CONTRIBUTING.md',
    chat: { platform: 'Discord', channel: '#web-dev' },
    mentoringHours: 'Selasa 19.00–20.00 WIB',
    officeHours: 'Sabtu pagi',
    issues: [
      { number: 38, title: 'Tambah dark mode di halaman menu', labels: ['area:web', 'ui'], goodFirstIssue: true, claimedBy: 'alya' },
      { number: 41, title: 'Perbaiki typo di halaman antrean', labels: ['docs'], goodFirstIssue: true, claimedBy: null },
      { number: 44, title: 'Tampilkan estimasi waktu tunggu antrean', labels: ['area:web', 'feature'], goodFirstIssue: false, claimedBy: null },
      { number: 47, title: 'Tombol "pesan lagi" di riwayat pesanan', labels: ['ui'], goodFirstIssue: true, claimedBy: null },
    ],
    questions: [
      { author: 'Nadia', isMaintainer: false, text: 'Kalau belum pernah pakai TypeScript, masih bisa ambil issue di sini?', time: '2 hari lalu' },
      { author: 'Rafi', isMaintainer: true, text: 'Bisa. Issue #41 dan #47 hampir tidak menyentuh tipe. Mulai dari situ dulu.', time: '2 hari lalu' },
    ],
  },
  'jadwal-api': {
    description: ['REST API untuk jadwal kuliah lintas fakultas. Fokus saat ini: validasi jadwal bentrok dan menambah test.'],
    estimatedHours: 12,
    maintainers: [{ login: 'bayu', name: 'Bayu Saputra', color: 'bg-emerald-600' }],
    contributionSteps: [...COMMON_STEPS, 'Salin .env.example, jalankan composer install dan php artisan migrate.', 'Jalankan php artisan test sebelum membuka PR.'],
    contributingPath: 'CONTRIBUTING.md',
    chat: { platform: 'Discord', channel: '#web-dev' },
    mentoringHours: 'Kamis 20.00–21.00 WIB',
    officeHours: 'Minggu sore',
    issues: [
      { number: 12, title: 'Validasi bentrok ruangan pada jam yang sama', labels: ['backend'], goodFirstIssue: false, claimedBy: null },
      { number: 15, title: 'Tambah test untuk endpoint jadwal dosen', labels: ['test'], goodFirstIssue: true, claimedBy: null },
    ],
    questions: [],
  },
  'cek-hoaks': {
    description: ['Model klasifikasi judul berita berbahasa Indonesia. Sekarang tim sedang membersihkan dataset sebelum melatih ulang model.'],
    estimatedHours: 10,
    maintainers: [{ login: 'sari', name: 'Sari Wulandari', color: 'bg-rose-500' }],
    contributionSteps: [...COMMON_STEPS, 'Buat virtualenv dan pip install -r requirements.txt.', 'Kerjakan di notebook baru, jangan menimpa notebook lama.'],
    contributingPath: null,
    chat: { platform: 'Discord', channel: '#ml' },
    mentoringHours: 'Rabu 19.00–20.00 WIB',
    officeHours: 'Sabtu siang',
    issues: [
      { number: 17, title: 'Buang baris duplikat di dataset 2025', labels: ['data'], goodFirstIssue: true, claimedBy: 'bima' },
      { number: 21, title: 'Bandingkan TF-IDF dengan IndoBERT kecil', labels: ['model'], goodFirstIssue: false, claimedBy: null },
    ],
    questions: [],
  },
  'pilah-sampah': {
    description: ['Mengenali jenis sampah dari foto. Banyak issue yang tidak butuh pengalaman ML: menambah contoh data dan merapikan notebook.'],
    estimatedHours: 5,
    maintainers: [{ login: 'sari', name: 'Sari Wulandari', color: 'bg-rose-500' }],
    contributionSteps: [...COMMON_STEPS, 'Ikuti panduan format foto di folder data/.'],
    contributingPath: 'CONTRIBUTING.md',
    chat: { platform: 'Discord', channel: '#ml' },
    mentoringHours: 'Rabu 19.00–20.00 WIB',
    officeHours: 'Sabtu siang',
    issues: [
      { number: 5, title: 'Tambah 20 contoh foto sampah kaca', labels: ['data'], goodFirstIssue: true, claimedBy: null },
      { number: 8, title: 'Rapikan notebook eksplorasi data', labels: ['notebook'], goodFirstIssue: true, claimedBy: null },
    ],
    questions: [],
  },
  'commit-helper': {
    description: ['CLI kecil yang membantu menulis pesan commit yang rapi. Kodenya pendek, jadi enak dibaca dari awal sampai akhir.'],
    estimatedHours: 4,
    maintainers: [{ login: 'dimas', name: 'Dimas Arya', color: 'bg-cyan-600' }],
    contributionSteps: [...COMMON_STEPS, 'Jalankan npm link supaya perintahnya bisa dicoba langsung.'],
    contributingPath: 'CONTRIBUTING.md',
    chat: { platform: 'Discord', channel: '#tools' },
    mentoringHours: 'Senin 19.00–20.00 WIB',
    officeHours: 'Jumat malam',
    issues: [
      { number: 3, title: 'Dukung tipe commit "docs" dan "test"', labels: ['feature'], goodFirstIssue: true, claimedBy: null },
      { number: 6, title: 'Pesan error yang lebih jelas saat bukan repo git', labels: ['dx'], goodFirstIssue: true, claimedBy: null },
    ],
    questions: [],
  },
  'md-lint': {
    description: ['Pemeriksa format README untuk semua repo di organisasi, dijalankan lewat GitHub Actions.'],
    estimatedHours: 8,
    maintainers: [{ login: 'dimas', name: 'Dimas Arya', color: 'bg-cyan-600' }],
    contributionSteps: [...COMMON_STEPS, 'Jalankan go test ./... sebelum membuka PR.'],
    contributingPath: null,
    chat: { platform: 'Discord', channel: '#tools' },
    mentoringHours: 'Senin 19.00–20.00 WIB',
    officeHours: 'Jumat malam',
    issues: [{ number: 9, title: 'Aturan baru: judul README wajib satu H1', labels: ['rule'], goodFirstIssue: false, claimedBy: null }],
    questions: [],
  },
  'peta-gedung': {
    description: ['Aplikasi mobile berisi denah gedung kampus. Bisa mulai dari terjemahan teks dan ikon, tanpa harus paham Flutter dulu.'],
    estimatedHours: 6,
    maintainers: [{ login: 'nadia', name: 'Nadia Putri', color: 'bg-amber-600' }],
    contributionSteps: [...COMMON_STEPS, 'Pasang Flutter SDK, lalu jalankan flutter run di emulator.'],
    contributingPath: 'CONTRIBUTING.md',
    chat: { platform: 'Discord', channel: '#mobile' },
    mentoringHours: 'Kamis 19.00–20.00 WIB',
    officeHours: 'Sabtu pagi',
    issues: [
      { number: 9, title: 'Fitur pencarian ruangan dari data JSON', labels: ['feature'], goodFirstIssue: false, claimedBy: 'dimas' },
      { number: 11, title: 'Terjemahkan teks menu ke bahasa Inggris', labels: ['i18n'], goodFirstIssue: true, claimedBy: null },
    ],
    questions: [],
  },
  'kit-ui': {
    description: ['Komponen UI bersama yang dipakai project lain. Cocok untuk yang suka desain sekaligus kode.'],
    estimatedHours: 8,
    maintainers: [{ login: 'nadia', name: 'Nadia Putri', color: 'bg-amber-600' }],
    contributionSteps: [...COMMON_STEPS, 'Jalankan npm run storybook untuk melihat komponen.'],
    contributingPath: 'CONTRIBUTING.md',
    chat: { platform: 'Discord', channel: '#design' },
    mentoringHours: 'Kamis 19.00–20.00 WIB',
    officeHours: 'Sabtu pagi',
    issues: [{ number: 14, title: 'Komponen Badge dengan 4 varian warna', labels: ['component'], goodFirstIssue: true, claimedBy: null }],
    questions: [],
  },
};

/** Detail project berdasarkan slug, atau null bila tidak ada (tampilkan halaman 404). */
export function getProjectDetail(slug: string): ProjectDetail | null {
  const project = PROJECTS.find((p) => p.slug === slug);
  const extra = DETAILS[slug];
  return project && extra ? { ...project, ...extra } : null;
}
