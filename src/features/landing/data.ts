/**
 * Konstanta landing page. Tidak ada lagi data project/thread contoh:
 * daftar project diambil dari `GET /api/v1/projects` dan diskusi dari API forum.
 */

export const GITHUB_ORG_URL = 'https://github.com/contribo-id';

/**
 * Tautan komunitas eksternal. Invite Discord belum tersedia, jadi CTA
 * diarahkan ke GitHub Discussions agar tidak ada tautan mati (`#`).
 */
export const COMMUNITY_URL = 'https://github.com/orgs/contribo-id/discussions';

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
