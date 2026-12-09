import { useEffect } from 'react';

/** Alamat publik situs produksi (docs/02: contribo.id). Bukan rahasia. */
export const SITE_URL = 'https://contribo.id';

function setHeadTag(selector: string, attr: 'href' | 'content', value: string) {
  document.head.querySelector(selector)?.setAttribute(attr, value);
}

/**
 * Samakan <link rel="canonical"> dan og:url dengan halaman yang sedang dibuka.
 *
 * SPA memakai satu index.html untuk semua URL, jadi nilai statis di sana selalu
 * menunjuk ke beranda. Tanpa ini, /projects atau /learn akan dianggap duplikat beranda
 * oleh mesin pencari. Query string dan hash sengaja dibuang.
 */
export function useCanonicalUrl(pathname: string) {
  useEffect(() => {
    const clean = pathname.replace(/\/+$/, '') || '/';
    const url = `${SITE_URL}${clean === '/' ? '/' : clean}`;
    setHeadTag('link[rel="canonical"]', 'href', url);
    setHeadTag('meta[property="og:url"]', 'content', url);
  }, [pathname]);
}
