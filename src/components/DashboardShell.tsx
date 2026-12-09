import { useEffect, useRef, useState, type ComponentType, type ReactNode, type SVGProps } from 'react';
import type { AuthUser } from '../features/auth/types';
import {
  BadgeIcon,
  BookIcon,
  CloseIcon,
  FolderIcon,
  GridIcon,
  HomeIcon,
  LogoutIcon,
  MenuIcon,
  SettingsIcon,
  ShieldIcon,
  WrenchIcon,
} from '../features/landing/components/Icons';
import { BrandMark } from '../features/landing/components/Navbar';
import { Link, usePathname } from '../lib/router';

type Icon = ComponentType<SVGProps<SVGSVGElement> & { size?: number }>;

interface NavItem {
  to: string;
  label: string;
  icon: Icon;
  /** Menentukan apakah item ini aktif untuk pathname tertentu. */
  match: (pathname: string) => boolean;
}

interface NavGroup {
  title: string;
  items: NavItem[];
}

const ROLE_LABEL: Record<AuthUser['role'], string> = {
  contributor: 'Kontributor',
  maintainer: 'Maintainer',
  admin: 'Admin',
};

/** Susun menu sidebar sesuai peran pengguna. Menu Maintainer/Admin hanya tampil bagi yang berhak. */
function buildNav(user: AuthUser): NavGroup[] {
  const groups: NavGroup[] = [
    {
      title: 'Ruang kerja',
      items: [
        { to: '/dashboard', label: 'Dashboard', icon: GridIcon, match: (p) => p.startsWith('/dashboard') },
        { to: '/projects', label: 'Projects', icon: FolderIcon, match: (p) => p.startsWith('/projects') },
        { to: '/learn', label: 'Belajar', icon: BookIcon, match: (p) => p.startsWith('/learn') },
      ],
    },
  ];

  if (user.role !== 'admin') {
    groups.push({
      title: 'Profil',
      items: [{ to: `/u/${user.login}`, label: 'Portofolio saya', icon: BadgeIcon, match: (p) => p === `/u/${user.login}` }],
    });
  }

  const manage: NavItem[] = [];
  if (user.role === 'maintainer' || user.role === 'admin') {
    manage.push({ to: '/maintainer', label: 'Maintainer', icon: WrenchIcon, match: (p) => p.startsWith('/maintainer') });
  }
  if (user.role === 'admin') {
    manage.push({ to: '/admin', label: 'Admin', icon: ShieldIcon, match: (p) => p.startsWith('/admin') });
  }
  if (manage.length) groups.push({ title: 'Kelola', items: manage });

  return groups;
}

interface Props {
  user: AuthUser;
  onLogout: () => void;
  children: ReactNode;
}

/**
 * Kerangka halaman untuk pengguna yang sudah login: sidebar vertikal di kiri
 * dan area konten mengisi sisa layar. Pengunjung tamu tetap memakai AppShell (navbar atas).
 * Di layar kecil sidebar menjadi drawer yang dibuka dari tombol menu.
 */
export default function DashboardShell({ user, onLogout, children }: Props) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const drawerRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const groups = buildNav(user);

  // Tutup drawer saat pindah halaman.
  useEffect(() => setDrawerOpen(false), [pathname]);

  // Drawer mobile (WCAG 2.1 AA): fokus masuk ke drawer, Tab berputar di dalamnya,
  // Esc menutup, dan fokus kembali ke tombol menu. Scroll halaman di belakangnya dikunci.
  useEffect(() => {
    if (!drawerOpen) return;
    const menuButton = menuButtonRef.current;
    const focusables = () =>
      Array.from(drawerRef.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []);
    focusables()[0]?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      menuButton?.focus();
    };
  }, [drawerOpen]);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between px-5">
        <Link to="/dashboard" aria-label="Contribo, ke dashboard">
          <BrandMark />
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-ink lg:hidden"
          aria-label="Tutup menu"
        >
          <CloseIcon size={20} />
        </button>
      </div>

      <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label="Navigasi dashboard">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="px-3 font-mono text-[11px] uppercase tracking-[0.14em] text-slate-500">{group.title}</p>
            <ul className="mt-2 space-y-0.5">
              {group.items.map(({ to, label, icon: ItemIcon, match }) => {
                const active = match(pathname);
                return (
                  <li key={to}>
                    <Link
                      to={to}
                      aria-current={active ? 'page' : undefined}
                      className={`group relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                        active ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-ink'
                      }`}
                    >
                      {/* Penanda menu aktif di tepi kiri */}
                      <span
                        aria-hidden="true"
                        className={`absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-brand-600 transition-opacity ${active ? 'opacity-100' : 'opacity-0'}`}
                      />
                      <ItemIcon size={18} className={active ? 'text-brand-600' : 'text-slate-400 group-hover:text-ink'} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="shrink-0 space-y-0.5 border-t border-line p-3">
        <Link
          to="/settings"
          aria-current={pathname.startsWith('/settings') ? 'page' : undefined}
          className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
            pathname.startsWith('/settings') ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-ink'
          }`}
        >
          <SettingsIcon size={18} className="text-slate-400" /> Pengaturan
        </Link>
        <Link to="/" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-ink">
          <HomeIcon size={18} className="text-slate-400" /> Halaman utama
        </Link>

        {/* Kartu pengguna */}
        <div className="mt-2 flex items-center gap-3 rounded-xl border border-line bg-paper p-2.5">
          {user.avatar_url ? (
            <img src={user.avatar_url} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover" />
          ) : (
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">{user.initials}</span>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-ink">{user.name}</p>
            <p className="truncate font-mono text-[11px] text-slate-500">
              @{user.login} · {ROLE_LABEL[user.role]}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-white hover:text-ink"
            aria-label="Keluar"
            title="Keluar"
          >
            <LogoutIcon size={18} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-paper font-sans text-ink antialiased">
      {/* Sidebar desktop: tetap di kiri setinggi layar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-line bg-white lg:block">{sidebar}</aside>

      {/* Bar atas mobile */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
        <button
          ref={menuButtonRef}
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="rounded-lg p-2 text-ink hover:bg-slate-100"
          aria-label="Buka menu"
          aria-expanded={drawerOpen}
        >
          <MenuIcon size={22} />
        </button>
        <Link to="/dashboard" aria-label="Contribo, ke dashboard">
          <BrandMark />
        </Link>
        {user.avatar_url ? (
          <img src={user.avatar_url} alt="" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-600 text-[11px] font-bold text-white">{user.initials}</span>
        )}
      </header>

      {/* Drawer mobile */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setDrawerOpen(false)} />
          <aside ref={drawerRef} className="drawer-in absolute inset-y-0 left-0 w-72 max-w-[85vw] border-r border-line bg-white">{sidebar}</aside>
        </div>
      )}

      {/* Konten utama mengisi sisa layar */}
      <main className="min-w-0 lg:pl-64">
        {/* PRD §4.1: setelah login, pengguna menyetujui kebijakan privasi lalu memilih bidang & level.
            Tanpa itu, endpoint bertanda O (klaim, follow, forum) menolak dengan 403 consent_required. */}
        {!user.onboarded && (
          <div className="border-b border-amber-200 bg-amber-50 px-5 py-3">
            <p className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-sm text-amber-900">
              <span>Lengkapi onboarding dulu (persetujuan privasi, bidang, dan level) supaya bisa klaim issue dan ikut diskusi.</span>
              <Link to="/onboarding" className="rounded-lg bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-600">
                Lengkapi sekarang
              </Link>
            </p>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
