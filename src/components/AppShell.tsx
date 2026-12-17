import { useState, type ReactNode } from 'react';
import { userHandle, type AuthUser } from '../features/auth/types';
import Footer from '../features/landing/components/Footer';
import { CloseIcon, GitHubIcon, MenuIcon } from '../features/landing/components/Icons';
import { BrandMark } from '../features/landing/components/Navbar';
import { Link, usePathname } from '../lib/router';
import { dashboardPath } from '../lib/routes';

interface AppShellProps {
  user: AuthUser | null;
  onLogout: () => void;
  children: ReactNode;
}

/**
 * Kerangka halaman aplikasi (selain Landing Page) dengan navigasi yang membedakan
 * pengunjung tamu (Masuk dengan GitHub) dan pengguna yang sudah login (Dashboard & Portofolio Saya).
 */
export default function AppShell({ user, onLogout, children }: AppShellProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const navLinks = user
    ? [
        { to: '/projects', label: 'Projects', active: pathname.startsWith('/projects') },
        { to: '/forum', label: 'Forum', active: pathname.startsWith('/forum') },
        { to: '/learn', label: 'Belajar', active: pathname.startsWith('/learn') },
        { to: dashboardPath(user), label: 'Dashboard', active: pathname === dashboardPath(user) },
        { to: dashboardPath(user, 'notifications'), label: 'Notifikasi', active: pathname === dashboardPath(user, 'notifications') },
        ...(user.maintained_project_ids.length > 0 || user.role === 'admin'
          ? [{ to: dashboardPath(user, 'maintainer'), label: 'Maintainer', active: pathname === dashboardPath(user, 'maintainer') }]
          : []),
        ...(user.role !== 'admin'
          ? [{ to: `/u/${user.login}`, label: 'Portofolio Saya', active: pathname === `/u/${user.login}` }]
          : []),
      ]
    : [
        { to: '/', label: 'Beranda', active: pathname === '/' },
        { to: '/projects', label: 'Projects', active: pathname.startsWith('/projects') },
        { to: '/forum', label: 'Forum', active: pathname.startsWith('/forum') },
        { to: '/learn', label: 'Belajar', active: pathname.startsWith('/learn') },
        { to: '/metrics', label: 'Metrik', active: pathname.startsWith('/metrics') },
      ];

  return (
    <div className="flex min-h-screen flex-col bg-paper font-sans text-ink antialiased">
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5" aria-label="Navigasi aplikasi">
          <Link to="/" aria-label="Contribo, kembali ke beranda">
            <BrandMark />
          </Link>

          <ul className="hidden items-center gap-1 lg:flex">
            {navLinks.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  aria-current={item.active ? 'page' : undefined}
                  className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    item.active ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100 hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="hidden items-center gap-2 lg:flex">
            {user ? (
              <>
                <Link
                  to={dashboardPath(user, 'settings')}
                  className="inline-flex items-center gap-2 rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-semibold text-ink transition hover:border-slate-400"
                  title="Pengaturan akun & privasi"
                >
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
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded-lg px-2.5 py-2 text-xs font-semibold text-slate-500 transition hover:text-ink"
                >
                  Keluar
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
              >
                <GitHubIcon size={15} /> Masuk dengan GitHub
              </Link>
            )}
          </div>

          <button
            type="button"
            className="rounded-lg p-2 text-ink lg:hidden"
            aria-label={open ? 'Tutup menu' : 'Buka menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <CloseIcon size={22} /> : <MenuIcon size={22} />}
          </button>
        </nav>

        {open && (
          <div className="enter border-t border-line bg-white px-5 pb-5 pt-2 lg:hidden">
            {navLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between border-b border-line py-3 text-sm font-semibold ${
                  item.active ? 'text-brand-700' : 'text-ink'
                }`}
              >
                {item.label}
                {item.active && <span className="h-1.5 w-1.5 rounded-full bg-brand-600" aria-hidden="true" />}
              </Link>
            ))}
            <div className="mt-4">
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    onLogout();
                    setOpen(false);
                  }}
                  className="w-full rounded-lg border border-line py-2.5 text-center text-sm font-semibold text-ink"
                >
                  Keluar ({userHandle(user)})
                </button>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setOpen(false)}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-ink py-2.5 text-sm font-semibold text-white"
                >
                  <GitHubIcon size={15} /> Masuk dengan GitHub
                </Link>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
