import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from '../../../lib/router';
import { userHandle, type AuthUser } from '../../auth/types';
import { COMMUNITY_URL } from '../data';
import { useActiveSection } from '../hooks';
import { dashboardPath } from '../../../lib/routes';
import { ChatIcon, CloseIcon, GitHubIcon, MenuIcon } from './Icons';

const LINKS = [
  { href: '#projects', label: 'Projects' },
  { href: '#how-it-works', label: 'How It Works' },
  { href: '#discussions', label: 'Discussions' },
  { href: '#community', label: 'Community' },
];

/**
 * Section yang dipantau scrollspy, berurutan dari atas ke bawah halaman, beserta
 * menu yang ditandai saat section itu dibaca. Section "mesin" (#machine) menjelaskan
 * aturan kontribusi, jadi ikut menandai "How It Works".
 */
const SECTION_TO_LINK: Record<string, string> = {
  projects: '#projects',
  'how-it-works': '#how-it-works',
  discussions: '#discussions',
  machine: '#how-it-works',
  community: '#community',
};
const TRACKED_SECTIONS = Object.keys(SECTION_TO_LINK);

/** Lama menu yang diklik "dikunci" sebagai aktif selama smooth scroll berjalan (ms). */
const CLICK_LOCK_MS = 900;

/** Logo: tanda kurung kode di kotak tinta, diikuti nama. */
export function BrandMark() {
  return (
    <span className="flex items-center gap-2 text-[17px] font-extrabold tracking-tight text-ink">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink font-mono text-[11px] text-white">
        &lt;<span className="text-brand-200">c</span>/&gt;
      </span>
      Contribo
    </span>
  );
}

/**
 * Navbar lengket dengan penanda menu aktif.
 * - Pil latar bergeser ke menu yang sedang di-hover, lalu kembali ke menu aktif.
 * - Menu aktif (dari scrollspy) berwarna brand dan punya titik kecil di bawahnya.
 */
interface NavbarProps {
  user?: AuthUser | null;
  onLogout?: () => void;
}

export default function Navbar({ user = null, onLogout }: NavbarProps) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hovered, setHovered] = useState<string | null>(null);
  const [clicked, setClicked] = useState<string | null>(null);

  const spySection = useActiveSection(TRACKED_SECTIONS);
  // Saat menu baru diklik, tandai menu itu langsung, jangan menunggu scroll selesai
  // (kalau tidak, penanda akan "melompati" section yang dilewati smooth scroll).
  const activeHref = clicked ?? (spySection ? SECTION_TO_LINK[spySection] : null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!clicked) return;
    const id = window.setTimeout(() => setClicked(null), CLICK_LOCK_MS);
    return () => window.clearTimeout(id);
  }, [clicked]);

  // Posisi pil latar: diukur dari elemen tautan yang menjadi targetnya.
  const linkRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const listRef = useRef<HTMLUListElement>(null);
  const [pill, setPill] = useState<{ left: number; width: number } | null>(null);
  const pillTarget = hovered ?? activeHref;

  useLayoutEffect(() => {
    const measure = () => {
      const el = pillTarget ? linkRefs.current[pillTarget] : null;
      const list = listRef.current;
      if (!el || !list) return setPill(null);
      // Diukur relatif ke <ul>, karena tiap <li> sendiri berposisi relative.
      const left = el.getBoundingClientRect().left - list.getBoundingClientRect().left;
      setPill({ left, width: el.offsetWidth });
    };
    measure();
    // Lebar menu berubah setelah font web selesai dimuat; ukur ulang saat itu.
    document.fonts?.ready.then(measure);
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [pillTarget]);

  const pillOnActive = pillTarget !== null && pillTarget === activeHref;

  return (
    <header className={`sticky top-0 z-40 bg-white/90 backdrop-blur transition-colors ${scrolled || open ? 'border-b border-line' : 'border-b border-transparent'}`}>
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5" aria-label="Navigasi utama">
        <a href="#top" aria-label="Contribo, ke atas halaman" onClick={() => setClicked(null)}><BrandMark /></a>

        <ul ref={listRef} className="relative hidden items-center gap-1 xl:flex" onMouseLeave={() => setHovered(null)}>
          {/* Pil latar yang bergeser */}
          <span
            aria-hidden="true"
            className={`absolute top-1/2 h-9 -translate-y-1/2 rounded-lg transition-all duration-300 ease-out ${pillOnActive ? 'bg-brand-50' : 'bg-slate-100'}`}
            style={{ left: pill?.left ?? 0, width: pill?.width ?? 0, opacity: pill ? 1 : 0 }}
          />
          {LINKS.map((l) => {
            const active = l.href === activeHref;
            return (
              <li key={l.href} className="relative">
                <a
                  ref={(el) => {
                    linkRefs.current[l.href] = el;
                  }}
                  href={l.href}
                  aria-current={active ? 'location' : undefined}
                  onMouseEnter={() => setHovered(l.href)}
                  onFocus={() => setHovered(l.href)}
                  onBlur={() => setHovered(null)}
                  onClick={() => setClicked(l.href)}
                  className={`relative block rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${active ? 'text-brand-700' : 'text-slate-600 hover:text-ink'}`}
                >
                  {l.label}
                  {/* Titik penanda menu aktif */}
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-brand-600 transition-all duration-300 ${active ? 'scale-100 opacity-100' : 'scale-0 opacity-0'}`}
                  />
                </a>
              </li>
            );
          })}
        </ul>

        <div className="hidden items-center gap-2 xl:flex">
          <Link to="/learn" className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100">
            Belajar
          </Link>
          <Link to="/forum" className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100">
            Forum
          </Link>
          <a href={COMMUNITY_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100">
            <ChatIcon size={16} /> Diskusi
          </a>
          {user ? (
            <>
              <Link to={dashboardPath(user)} className="rounded-lg px-3 py-2 text-sm font-semibold text-ink transition-colors hover:bg-slate-100">
                Dashboard
              </Link>
              <Link to={user.role === 'admin' ? '/dashboard/admin' : `/u/${user.login}`} className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-slate-400">
                {user.avatar_url ? (
                  <img
                    src={user.avatar_url}
                    alt={user.name}
                    className="h-5 w-5 rounded-full object-cover"
                  />
                ) : (
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-brand-600 text-[10px] font-bold text-white">
                    {user.initials}
                  </span>
                )}
                {userHandle(user)}
              </Link>
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 transition hover:text-ink"
                >
                  Keluar
                </button>
              )}
            </>
          ) : (
            <Link to="/login" className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600">
              <GitHubIcon size={15} /> Masuk dengan GitHub
            </Link>
          )}
        </div>

        <button
          className="rounded-lg p-2 text-ink xl:hidden"
          aria-label={open ? 'Tutup menu' : 'Buka menu'}
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="enter border-t border-line bg-white px-5 pb-5 pt-2 xl:hidden">
          {LINKS.map((l) => {
            const active = l.href === activeHref;
            return (
              <a
                key={l.href}
                href={l.href}
                aria-current={active ? 'location' : undefined}
                onClick={() => {
                  setClicked(l.href);
                  setOpen(false);
                }}
                className={`flex items-center justify-between border-b border-line py-3 font-semibold transition-colors ${active ? 'text-brand-700' : 'text-ink active:text-brand-600'}`}
              >
                {l.label}
                {active && <span className="h-1.5 w-1.5 rounded-full bg-brand-600" aria-hidden="true" />}
              </a>
            );
          })}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link to="/learn" onClick={() => setOpen(false)} className="rounded-lg border border-line py-2.5 text-center text-sm font-semibold">
              Belajar
            </Link>
            <Link to="/forum" onClick={() => setOpen(false)} className="rounded-lg border border-line py-2.5 text-center text-sm font-semibold">
              Forum
            </Link>
            {user ? (
              <>
                <Link to={dashboardPath(user)} onClick={() => setOpen(false)} className="rounded-lg border border-line py-2.5 text-center text-sm font-semibold">
                  Dashboard
                </Link>
                <Link to={user.role === 'admin' ? '/dashboard/admin' : `/u/${user.login}`} onClick={() => setOpen(false)} className="rounded-lg bg-ink py-2.5 text-center text-sm font-semibold text-white">
                  {user.role === 'admin' ? 'Panel Admin' : 'Portofolio Saya'}
                </Link>
              </>
            ) : (
              <>
                <Link to="/projects" onClick={() => setOpen(false)} className="rounded-lg border border-line py-2.5 text-center text-sm font-semibold">
                  Katalog
                </Link>
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="rounded-lg bg-ink py-2.5 text-center text-sm font-semibold text-white"
                >
                  Masuk GitHub
                </Link>
              </>
            )}
          </div>
          <a
            href={COMMUNITY_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex items-center justify-center gap-1.5 rounded-lg border border-line py-2.5 text-sm font-semibold text-slate-700"
          >
            <ChatIcon size={16} /> Diskusi
          </a>
        </div>
      )}
    </header>
  );
}
