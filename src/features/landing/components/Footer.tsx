import { Link } from '../../../lib/router';
import { COMMUNITY_URL, GITHUB_ORG_URL } from '../data';
import { BrandMark } from './Navbar';

/** Kolom tautan footer. Semua tautan internal memakai SPA Link agar tidak memuat ulang halaman. */
const COLUMNS: { title: string; links: [label: string, href: string, internal?: boolean][] }[] = [
  {
    title: 'Platform',
    links: [
      ['Projects', '/projects', true],
      ['Forum', '/forum', true],
      ['Belajar', '/learn', true],
      ['Metrik', '/metrics', true],
      ['Status layanan', '/status', true],
    ],
  },
  {
    title: 'Kategori',
    links: [
      ['Web', '/projects?category=web', true],
      ['Mobile', '/projects?category=mobile', true],
      ['Data & AI', '/projects?category=data-ai', true],
      ['Tools', '/projects?category=tools', true],
    ],
  },
  {
    title: 'Komunitas',
    links: [
      ['GitHub Org', GITHUB_ORG_URL],
      ['GitHub Discussions', COMMUNITY_URL],
      ['Tentang Contribo', '/about', true],
      ['Kontak', '/contact', true],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['Kebijakan Privasi', '/privacy', true],
      ['Syarat & Ketentuan', '/terms', true],
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-line bg-paper">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-2 lg:grid-cols-[1.6fr_repeat(4,1fr)]">
        <div>
          <BrandMark />
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-600">
            Komunitas mahasiswa yang belajar lewat kontribusi ke project open source sungguhan.
          </p>
        </div>
        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h3 className="text-sm font-bold text-ink">{col.title}</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-600">
              {col.links.map(([label, href, internal]) => (
                <li key={label}>
                  {internal ? (
                    <Link className="transition-colors hover:text-ink" to={href}>{label}</Link>
                  ) : (
                    <a className="transition-colors hover:text-ink" href={href} target="_blank" rel="noreferrer">{label}</a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Contribo · Dibuat oleh komunitas</p>
          <p className="flex gap-4">
            <Link to="/privacy" className="hover:text-ink">Privasi</Link>
            <Link to="/terms" className="hover:text-ink">Syarat</Link>
            <span className="font-mono">contribo.id</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
