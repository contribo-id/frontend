import { useEffect } from 'react';

/** Alamat publik situs produksi (docs/02: contribo.id). Bukan rahasia. */
export const SITE_URL = 'https://contribo.id';

interface PageMeta {
  title: string;
  description: string;
}

const STATIC_META: Record<string, PageMeta> = {
  '/': {
    title: 'Contribo — Kontribusi open source yang tercatat',
    description:
      'Temukan project open source Indonesia, klaim issue untuk pemula, dan bangun portofolio dari pull request yang terverifikasi maintainer.',
  },
  '/projects': {
    title: 'Katalog Project — Contribo',
    description: 'Jelajahi project open source Contribo, filter berdasarkan kategori, tingkat kesulitan, dan issue good first issue.',
  },
  '/forum': {
    title: 'Forum Komunitas — Contribo',
    description: 'Diskusi per project untuk bertanya, berbagi progres, dan mencari tim kontributor.',
  },
  '/learn': {
    title: 'Belajar Kontribusi Open Source — Contribo',
    description: 'Modul singkat dan template issue/pull request untuk kontributor pemula.',
  },
  '/metrics': {
    title: 'Metrik Komunitas — Contribo',
    description: 'Angka kontribusi terbuka: kontributor, pull request, dan issue dari komunitas Contribo.',
  },
  '/status': {
    title: 'Status Layanan — Contribo',
    description: 'Status API, database, scheduler, queue, dan webhook GitHub Contribo secara langsung.',
  },
  '/about': {
    title: 'Tentang Contribo',
    description: 'Mengapa Contribo ada, bagaimana verifikasi kontribusi bekerja, dan siapa yang menjalankannya.',
  },
  '/contact': {
    title: 'Kontak — Contribo',
    description: 'Hubungi tim Contribo untuk pertanyaan, laporan, atau kerja sama.',
  },
  '/privacy': {
    title: 'Kebijakan Privasi — Contribo',
    description: 'Data apa yang dikumpulkan Contribo, untuk apa dipakai, dan hak pengguna atas datanya.',
  },
  '/terms': {
    title: 'Syarat & Ketentuan — Contribo',
    description: 'Aturan penggunaan layanan Contribo, kepemilikan kontribusi, dan batasan tanggung jawab.',
  },
  '/login': {
    title: 'Masuk — Contribo',
    description: 'Masuk dengan GitHub untuk mulai berkontribusi di Contribo.',
  },
  '/dashboard/user': {
    title: 'Dashboard — Contribo',
    description: 'Klaim issue, pull request, dan notifikasi kontribusimu di Contribo.',
  },
  '/dashboard/user/notifications': {
    title: 'Notifikasi — Contribo',
    description: 'Semua pembaruan klaim, review, dan aktivitas kontribusimu.',
  },
  '/dashboard/user/maintainer': {
    title: 'Dashboard Maintainer — Contribo',
    description: 'Kelola issue, review pull request, dan verifikasi kontribusi project.',
  },
  '/dashboard/admin': {
    title: 'Panel Admin — Contribo',
    description: 'Moderasi usulan project, laporan, pengguna, dan modul belajar Contribo.',
  },
  '/dashboard/user/settings': {
    title: 'Pengaturan Akun — Contribo',
    description: 'Atur visibilitas profil publik, CV, dan data akun Contribo.',
  },
};

function setHeadTag(selector: string, attr: 'href' | 'content', value: string) {
  document.head.querySelector(selector)?.setAttribute(attr, value);
}

function metaFor(pathname: string): PageMeta {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (STATIC_META[clean]) return STATIC_META[clean];

  const project = clean.match(/^\/projects\/([^/]+)$/);
  if (project) {
    const slug = decodeURIComponent(project[1]).replace(/-/g, ' ');
    return {
      title: `${slug} — Project Contribo`,
      description: `Issue, diskusi, dan cara berkontribusi di project ${slug} pada komunitas open source Contribo.`,
    };
  }

  const profile = clean.match(/^\/u\/([^/]+)$/);
  if (profile) {
    return {
      title: `@${decodeURIComponent(profile[1])} — Portofolio Contribo`,
      description: `Portofolio kontribusi open source @${decodeURIComponent(profile[1])} yang terverifikasi maintainer Contribo.`,
    };
  }

  const thread = clean.match(/^\/threads\/([^/]+)$/);
  if (thread) {
    return { title: `Diskusi #${thread[1]} — Contribo`, description: 'Thread diskusi komunitas Contribo.' };
  }

  const issue = clean.match(/^\/issues\/([^/]+)$/);
  if (issue) {
    return { title: `Issue #${issue[1]} — Contribo`, description: 'Detail issue open source di Contribo.' };
  }

  return {
    title: 'Halaman tidak ditemukan — Contribo',
    description: 'Halaman yang kamu cari tidak tersedia.',
  };
}

/**
 * Atur title, description, Open Graph, dan canonical sesuai halaman aktif.
 *
 * SPA memakai satu index.html untuk semua URL, jadi tanpa ini semua halaman
 * tampil dengan judul beranda yang sama di tab browser dan hasil pencarian.
 */
export function usePageMeta(pathname: string) {
  useEffect(() => {
    const clean = pathname.replace(/\/+$/, '') || '/';
    const url = `${SITE_URL}${clean === '/' ? '/' : clean}`;
    const meta = metaFor(clean);

    document.title = meta.title;
    setHeadTag('link[rel="canonical"]', 'href', url);
    setHeadTag('meta[name="description"]', 'content', meta.description);
    setHeadTag('meta[property="og:url"]', 'content', url);
    setHeadTag('meta[property="og:title"]', 'content', meta.title);
    setHeadTag('meta[property="og:description"]', 'content', meta.description);
    setHeadTag('meta[name="twitter:title"]', 'content', meta.title);
    setHeadTag('meta[name="twitter:description"]', 'content', meta.description);
  }, [pathname]);
}
