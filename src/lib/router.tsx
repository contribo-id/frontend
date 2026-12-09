/**
 * Router minimal berbasis History API, tanpa dependency tambahan.
 *
 * Cukup untuk dua halaman (landing dan detail project). Bila jumlah halaman
 * bertambah, pertimbangkan react-router (perlu persetujuan karena menambah dependency).
 *
 * Hosting: Cloudflare Pages tanpa 404.html otomatis mengarahkan semua path ke
 * index.html (docs/02 §7), dan Vite dev server melakukan hal yang sama.
 */
import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react';

const NAVIGATE_EVENT = 'app:navigate';

/**
 * Pindah halaman tanpa reload penuh. Tanpa hash: gulir ke atas.
 * Dengan hash (misal "/#projects"): gulir ke section itu setelah halaman tujuan dirender.
 */
export function navigate(to: string) {
  const hash = to.includes('#') ? to.slice(to.indexOf('#') + 1) : '';
  window.history.pushState(null, '', to);
  window.dispatchEvent(new Event(NAVIGATE_EVENT));

  if (!hash) {
    window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  // Tunggu React merender halaman tujuan dulu, baru cari elemennya.
  window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'instant' }), 0);
}

/** Path saat ini; ikut berubah saat navigate() dipanggil atau tombol back/forward ditekan. */
export function usePathname(): string {
  const [path, setPath] = useState(() => window.location.pathname);

  useEffect(() => {
    const update = () => setPath(window.location.pathname);
    window.addEventListener('popstate', update);
    window.addEventListener(NAVIGATE_EVENT, update);
    return () => {
      window.removeEventListener('popstate', update);
      window.removeEventListener(NAVIGATE_EVENT, update);
    };
  }, []);

  return path;
}

/**
 * Tautan internal. Klik biasa ditangani router; Ctrl/Cmd+klik atau klik tengah
 * tetap membuka tab baru seperti tautan biasa.
 */
export function Link({ to, onClick, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement> & { to: string }) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return <a href={to} onClick={handleClick} {...rest} />;
}
