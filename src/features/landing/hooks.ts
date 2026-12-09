import { useEffect, useRef, useState, useSyncExternalStore } from 'react';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

/**
 * true bila pengguna meminta gerakan minimal di pengaturan OS/browser.
 * Memakai useSyncExternalStore supaya aman untuk prerender: di server (dan saat
 * hydrate) nilainya false, lalu React langsung menyesuaikan dengan nilai browser.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}

/**
 * Scrollspy: mengembalikan id section yang sedang dibaca, atau null di atas halaman.
 * Section aktif = yang terakhir bagian atasnya sudah melewati garis `offset` piksel
 * dari atas layar (tepat di bawah navbar). Pendekatan posisi ini tetap benar walau
 * section bersarang (misalnya #discussions di dalam #how-it-works).
 */
export function useActiveSection(ids: string[], offset = 120): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = ids.join(',');

  useEffect(() => {
    const sectionIds = key.split(',');
    // Diukur langsung di event scroll (bukan lewat requestAnimationFrame) supaya penanda
    // tidak tertinggal saat frame tersendat; lima getBoundingClientRect per event itu murah.
    const measure = () => {
      let current: string | null = null;
      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= offset) current = id;
      }
      // Sudah mentok di bawah halaman: anggap section terakhir yang aktif.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = sectionIds[sectionIds.length - 1];
      }
      setActive(current);
    };
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [key, offset]);

  return active;
}

/**
 * Menandai elemen "terlihat" saat pertama kali masuk viewport (sekali saja).
 * Dipakai bersama kelas CSS .reveal / .draw-line / .pop di index.css.
 */
export function useInView<T extends Element>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [inView, threshold]);

  return { ref, inView };
}
