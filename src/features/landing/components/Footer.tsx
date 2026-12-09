import { DISCORD_URL, GITHUB_ORG_URL } from '../data';
import { BrandMark } from './Navbar';

/** Kolom tautan footer. Tautan "#" menunggu halaman aslinya dibuat. */
const COLUMNS: { title: string; links: [label: string, href: string][] }[] = [
  { title: 'Platform', links: [['Projects', '#projects'], ['How It Works', '#how-it-works'], ['Discussions', '#discussions'], ['Community', '#community']] },
  { title: 'Categories', links: [['Web Dev', '#projects'], ['Machine Learning', '#projects'], ['Tools', '#projects'], ['Other', '#projects']] },
  { title: 'Channels', links: [['GitHub Org', GITHUB_ORG_URL], ['Discord', DISCORD_URL]] },
  { title: 'Guidelines', links: [['Cara klaim issue', '#how-it-works'], ['Kode etik', '#'], ['Lapor masalah', '#']] },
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
              {col.links.map(([label, href]) => (
                <li key={label}><a className="transition-colors hover:text-ink" href={href}>{label}</a></li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <p>© {new Date().getFullYear()} Contribo</p>
          <p className="font-mono">contribo.id</p>
        </div>
      </div>
    </footer>
  );
}
