/**
 * Data CONTOH untuk landing page (belum dari API).
 * Saat disambungkan ke backend, daftar project diganti dengan endpoint
 * `GET /api/v1/projects` dan `GET /api/v1/filters` (docs/05-API-CONTRACT.md).
 * Sengaja tidak ada angka statistik atau testimoni: belum ada data nyatanya.
 */

export const GITHUB_ORG_URL = 'https://github.com/contribo-id';
/** Tautan undangan Discord belum ada; ganti saat server Discord siap. */
export const DISCORD_URL = '#';

export type CategoryId = 'web' | 'ml' | 'tools' | 'other';
export type CategoryFilter = 'all' | CategoryId;

export const CATEGORIES: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'web', label: 'Web Dev' },
  { id: 'ml', label: 'Machine Learning' },
  { id: 'tools', label: 'Tools' },
  { id: 'other', label: 'Other' },
];

/** Warna tag kategori: lembut, hanya sebagai penanda. */
export const CATEGORY_STYLE: Record<CategoryId, string> = {
  web: 'bg-amber-50 text-amber-800 ring-amber-200',
  ml: 'bg-cyan-50 text-cyan-800 ring-cyan-200',
  tools: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
  other: 'bg-rose-50 text-rose-800 ring-rose-200',
};

export type Difficulty = 'Pemula' | 'Menengah';

export interface Project {
  slug: string;
  name: string;
  category: CategoryId;
  difficulty: Difficulty;
  /** "Butuh kontributor" bila ada issue pemula yang belum diklaim. */
  status: 'Butuh kontributor' | 'Aktif';
  stack: string[];
  summary: string;
}

export const PROJECTS: Project[] = [
  { slug: 'kantin-kampus', name: 'Kantin Kampus', category: 'web', difficulty: 'Pemula', status: 'Butuh kontributor', stack: ['React', 'TypeScript'], summary: 'Menu dan antrean pesanan kantin. Banyak issue kecil di tampilan: cocok untuk PR pertama.' },
  { slug: 'jadwal-api', name: 'Jadwal Kuliah API', category: 'web', difficulty: 'Menengah', status: 'Aktif', stack: ['Laravel', 'MySQL'], summary: 'REST API jadwal kuliah. Sedang butuh bantuan di validasi bentrok jadwal dan test.' },
  { slug: 'cek-hoaks', name: 'Cek Hoaks', category: 'ml', difficulty: 'Menengah', status: 'Aktif', stack: ['Python', 'scikit-learn'], summary: 'Klasifikasi judul berita berbahasa Indonesia. Fokus sekarang: membersihkan dataset.' },
  { slug: 'pilah-sampah', name: 'Pilah Sampah', category: 'ml', difficulty: 'Pemula', status: 'Butuh kontributor', stack: ['Python', 'PyTorch'], summary: 'Mengenali jenis sampah dari foto. Ada issue untuk menambah contoh data dan notebook.' },
  { slug: 'commit-helper', name: 'Commit Helper', category: 'tools', difficulty: 'Pemula', status: 'Butuh kontributor', stack: ['Node.js', 'CLI'], summary: 'CLI kecil yang membantu menulis pesan commit yang rapi. Kodenya pendek dan mudah dibaca.' },
  { slug: 'md-lint', name: 'Markdown Lint', category: 'tools', difficulty: 'Menengah', status: 'Aktif', stack: ['Go', 'GitHub Actions'], summary: 'Pemeriksa format README untuk semua repo di organisasi. Butuh aturan baru dan test.' },
  { slug: 'peta-gedung', name: 'Peta Gedung', category: 'other', difficulty: 'Pemula', status: 'Butuh kontributor', stack: ['Flutter', 'Dart'], summary: 'Aplikasi mobile denah gedung kampus. Bisa mulai dari terjemahan teks dan ikon.' },
  { slug: 'kit-ui', name: 'Kit UI Bersama', category: 'other', difficulty: 'Menengah', status: 'Aktif', stack: ['Figma', 'Storybook'], summary: 'Komponen UI yang dipakai project lain. Cocok untuk yang suka desain sekaligus kode.' },
];

/** Satu tahap alur kontribusi; `stage` menentukan bagian grafik git yang menyala. */
export interface WorkflowStep {
  title: string;
  description: string;
}

export const WORKFLOW_STEPS: WorkflowStep[] = [
  { title: 'Pilih dan klaim issue', description: 'Cari issue berlabel good first issue, lalu klaim supaya tidak dikerjakan dobel. Satu orang maksimal 2 klaim aktif, masing-masing berlaku 7 hari.' },
  { title: 'Fork dan buat branch', description: 'Fork repo dari GitHub Org Contribo, buat branch dengan nama yang menjelaskan isinya, lalu kerjakan di komputermu.' },
  { title: 'Buka pull request', description: 'Jelaskan apa yang diubah dan kenapa. Tulis "Closes #38" supaya PR tertaut ke issue-nya.' },
  { title: 'Review dan revisi', description: 'Maintainer dan anggota lain memberi komentar. Revisi itu bagian normal dari proses, bukan tanda gagal.' },
  { title: 'Merge dan tercatat', description: 'Setelah di-merge dan diberi label contribo:valid oleh maintainer, PR muncul di profil portofolio publikmu.' },
];

export type MessageSource = 'forum' | 'discord';

export interface ThreadMessage {
  author: string;
  role?: 'Maintainer';
  text: string;
  source: MessageSource;
  /** Kelas warna avatar. */
  color: string;
}

export interface Thread {
  id: string;
  tab: string;
  title: string;
  /** Slug project terkait; dipakai tombol "Diskusi" di kartu project. */
  project: string;
  linkedRef: string;
  messages: ThreadMessage[];
}

export const THREADS: Thread[] = [
  {
    id: 'tanya', tab: 'Pertanyaan', project: 'kantin-kampus', linkedRef: 'issue #38',
    title: 'Dark mode: warnanya ambil dari mana?',
    messages: [
      { author: 'Alya', text: 'Aku ambil issue #38. Warna dark mode sebaiknya ditaruh di tailwind config atau di CSS variable?', source: 'forum', color: 'bg-brand-600' },
      { author: 'Rafi', role: 'Maintainer', text: 'CSS variable, biar komponen lama nggak perlu diubah satu-satu. Contohnya ada di src/styles/theme.css.', source: 'forum', color: 'bg-ink' },
      { author: 'Alya', text: 'Oke, sudah jalan. PR-nya aku buka sore ini.', source: 'forum', color: 'bg-brand-600' },
    ],
  },
  {
    id: 'progress', tab: 'Update progress', project: 'cek-hoaks', linkedRef: 'PR #17',
    title: 'Progres pembersihan dataset minggu ini',
    messages: [
      { author: 'Bima', text: '1.200 baris duplikat sudah dibuang. Notebook-nya ada di PR #17.', source: 'forum', color: 'bg-emerald-600' },
      { author: 'Sari', text: 'Aku cek label yang kosong ya. Ngobrol singkat di voice #ml jam 8 malam?', source: 'discord', color: 'bg-rose-500' },
      { author: 'Bima', text: 'Siap. Hasil obrolannya nanti aku rangkum lagi di thread ini.', source: 'forum', color: 'bg-emerald-600' },
    ],
  },
  {
    id: 'tim', tab: 'Cari tim', project: 'peta-gedung', linkedRef: 'issue #9',
    title: 'Cari 1 orang untuk fitur pencarian ruangan',
    messages: [
      { author: 'Nadia', text: 'Aku pegang UI-nya. Butuh satu orang yang mau urus data denah dari JSON.', source: 'forum', color: 'bg-amber-600' },
      { author: 'Dimas', text: 'Aku mau. Belum pernah Flutter, tapi sudah biasa olah JSON.', source: 'forum', color: 'bg-cyan-600' },
      { author: 'Nadia', text: 'Pas. Issue #9 aku assign ke kamu, kita sambung di #mobile.', source: 'discord', color: 'bg-amber-600' },
    ],
  },
];
