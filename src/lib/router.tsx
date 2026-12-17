import { useEffect, useState, type AnchorHTMLAttributes, type MouseEvent } from 'react';

/**
 * Router SPA ringan berbasis History API (tanpa dependency tambahan).
 * Menangani navigasi antar-halaman (`/`, `/projects`, `/projects/:slug`, `/u/:username`)
 * sekaligus tetap mendukung tautan hash (`/#projects`) saat kembali ke landing page.
 */

const NAV_EVENT = 'contribo:navigate';

/** Pindah ke path internal baru tanpa memuat ulang halaman. */
export function navigate(to: string, options: { replace?: boolean } = {}) {
  if (typeof window === 'undefined') return;
  const current = window.location.pathname + window.location.hash;
  if (current === to) {
    if (to.includes('#')) {
      const id = to.split('#')[1];
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
    return;
  }

  if (options.replace) window.history.replaceState({}, '', to);
  else window.history.pushState({}, '', to);
  window.dispatchEvent(new Event(NAV_EVENT));

  if (to.includes('#')) {
    const id = to.split('#')[1];
    window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    });
  } else {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
}

/** Mengembalikan pathname aktif dan otomatis re-render saat navigasi atau tombol Back/Forward dipakai. */
export function usePathname(): string {
  const [pathname, setPathname] = useState(() =>
    typeof window === 'undefined' ? '/' : window.location.pathname,
  );

  useEffect(() => {
    const sync = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', sync);
    window.addEventListener(NAV_EVENT, sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener(NAV_EVENT, sync);
    };
  }, []);

  return pathname;
}

interface LinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  to: string;
}

/**
 * Tautan internal SPA. Klik dengan modifier (Ctrl/Cmd/Shift/klik tengah)
 * tetap dibiarkan membuka tab baru secara normal oleh browser.
 */
export function Link({ to, onClick, target, ...rest }: LinkProps) {
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      target === '_blank'
    ) {
      return;
    }
    e.preventDefault();
    navigate(to);
  };

  return <a href={to} target={target} onClick={handleClick} {...rest} />;
}
