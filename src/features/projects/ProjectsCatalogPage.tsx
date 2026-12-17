import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { AuthUser } from '../auth/types';
import { ArrowRightIcon, GitHubIcon, IssueIcon } from '../landing/components/Icons';
import { Link } from '../../lib/router';
import {
  DIFFICULTY_LABEL,
  DIFFICULTY_OPTIONS,
  MAX_ACTIVE_CLAIMS,
  PROJECT_CATEGORIES,
  type DifficultyLevel,
  type ProjectCategory,
  type ProjectRecord,
} from './types';
import { api } from '../../lib/api';

interface Props {
  user: AuthUser | null;
  projects: ProjectRecord[];
  claimedIssueIds: number[];
}

/**
 * Halaman Katalog Proyek (`/projects`).
 * Mendukung pencarian teks, filter bidang, level kesulitan, dan toggle good first issue
 * selaras dengan parameter `GET /api/v1/projects` di docs/05-API-CONTRACT.md.
 */
export default function ProjectsCatalogPage({ user, projects, claimedIssueIds }: Props) {
  /** Filter kategori awal dibaca dari query string agar tautan footer `/projects?category=web` bekerja. */
  const initialCategory = (() => {
    const value = typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('category');
    return PROJECT_CATEGORIES.some((c) => c.id === value) ? (value as 'all' | ProjectCategory) : 'all';
  })();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | ProjectCategory>(initialCategory);
  const [difficulty, setDifficulty] = useState<'all' | DifficultyLevel>('all');
  const [onlyGoodFirst, setOnlyGoodFirst] = useState(false);
  const [availableTags, setAvailableTags] = useState<string[]>([]);
  const [tagFilter, setTagFilter] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<{ data?: { tags?: unknown } } | { tags?: unknown }>('/api/v1/filters')
      .then((res) => {
        const payload = 'data' in res.data && res.data.data && typeof res.data.data === 'object'
          ? res.data.data
          : res.data;
        const raw = (payload as { tags?: unknown }).tags;
        if (Array.isArray(raw)) {
          setAvailableTags(
            raw
              .map((tag) => typeof tag === 'string' ? tag : typeof tag === 'object' && tag && 'name' in tag ? String((tag as { name: unknown }).name) : '')
              .filter(Boolean),
          );
        }
      })
      .catch(() => setAvailableTags([]));
  }, []);

  const activeProjects = useMemo(() => projects.filter((p) => p.is_active !== false), [projects]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return activeProjects.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (difficulty !== 'all' && p.difficulty !== difficulty) return false;
      if (onlyGoodFirst && (p.good_first_issue_count ?? 0) === 0) return false;
      if (tagFilter && !p.tech_stack.some((tag) => tag.toLowerCase() === tagFilter.toLowerCase())) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.full_name.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.tech_stack.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [activeProjects, query, category, difficulty, onlyGoodFirst, tagFilter]);

  const countForCategory = (id: 'all' | ProjectCategory) =>
    id === 'all' ? activeProjects.length : activeProjects.filter((p) => p.category === id).length;

  const resetFilters = () => {
    setQuery('');
    setCategory('all');
    setDifficulty('all');
    setOnlyGoodFirst(false);
    setTagFilter(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-12 md:py-16">
      {/* Header halaman */}
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="max-w-2xl">
          <p className="font-mono text-xs font-medium uppercase tracking-[0.14em] text-brand-600">Katalog proyek</p>
          <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Temukan proyek dan issue pertamamu.
          </h1>
          <p className="mt-3 text-[16px] leading-relaxed text-slate-600">
            Jelajahi repositori open-source yang ditambahkan pemiliknya, lengkap dengan label bidang, tingkat kesulitan, dan panduan kontribusi.
          </p>
        </div>

        {/* Status slot klaim aktif (hanya ditampilkan saat sudah login) */}
        {user && (
          <div className="flex items-center gap-3 self-start rounded-xl border border-line bg-white px-4 py-3 md:self-auto">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wide text-slate-500">Klaim aktif</p>
              <p className="mt-0.5 font-mono text-base font-bold text-ink">
                {claimedIssueIds.length}/{MAX_ACTIVE_CLAIMS}{' '}
                <span className="font-sans text-xs font-medium text-slate-500">slot</span>
              </p>
            </div>
            <span className="h-8 w-px bg-line" aria-hidden="true" />
            <p className="max-w-[170px] text-xs leading-snug text-slate-600">
              Berlaku 7 hari per klaim agar issue tidak macet.
            </p>
          </div>
        )}
      </div>

      {/* Bilah pencarian dan filter */}
      <div className="mt-8 rounded-2xl border border-line bg-white p-4 sm:p-5">
        <div className="grid gap-3 md:grid-cols-[1fr_180px_auto]">
          <label className="block">
            <span className="sr-only">Cari proyek atau teknologi</span>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama proyek, topik, atau tech stack (mis. React, Python, Flutter)..."
              className="w-full rounded-lg border border-line bg-paper px-3.5 py-2.5 text-sm text-ink placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="sr-only">Filter tingkat kesulitan</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as 'all' | DifficultyLevel)}
              className="w-full rounded-lg border border-line bg-paper px-3 py-2.5 text-sm font-semibold text-ink focus:border-brand-500 focus:bg-white focus:outline-none"
            >
              {DIFFICULTY_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-paper px-3.5 py-2.5 text-sm font-semibold text-ink select-none hover:border-slate-400">
            <input
              type="checkbox"
              checked={onlyGoodFirst}
              onChange={(e) => setOnlyGoodFirst(e.target.checked)}
              className="h-4 w-4 rounded accent-brand-600"
            />
            <span>Good first issue</span>
          </label>
        </div>

        {/* Pil kategori bidang */}
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4" role="group" aria-label="Filter bidang">
          {PROJECT_CATEGORIES.map((c) => {
            const on = c.id === category;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setCategory(c.id)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                  on
                    ? 'border-ink bg-ink text-white'
                    : 'border-line bg-white text-slate-700 hover:border-slate-400'
                }`}
              >
                {c.label}
                <span className={`rounded-full px-1.5 text-xs ${on ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  {countForCategory(c.id)}
                </span>
              </button>
            );
          })}
          <span className="ml-auto font-mono text-xs text-slate-500">
            {filtered.length} proyek · data langsung dari API
          </span>
        </div>
        {availableTags.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-line pt-3" aria-label="Filter teknologi dari API">
            <span className="mr-1 font-mono text-[11px] uppercase text-slate-400">Teknologi</span>
            {availableTags.slice(0, 12).map((tag) => {
              const on = tagFilter?.toLowerCase() === tag.toLowerCase();
              return (
                <button
                  key={tag}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setTagFilter(on ? null : tag)}
                  className={`rounded-full border px-2.5 py-1 font-mono text-[11px] transition ${
                    on ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line bg-white text-slate-600 hover:border-slate-400'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Daftar kartu proyek */}
      {filtered.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-line bg-white px-6 py-14 text-center">
          <p className="text-base font-bold text-ink">
            {activeProjects.length === 0 ? 'Belum ada project yang terdaftar.' : 'Tidak ada proyek yang cocok dengan filter ini.'}
          </p>
          <p className="mt-1.5 text-sm text-slate-600">
            {activeProjects.length === 0
              ? 'Project akan muncul di sini setelah admin mendaftarkannya lewat panel admin.'
              : 'Coba hapus kata kunci pencarian atau pilih bidang lain.'}
          </p>
          {activeProjects.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              Reset semua filter
            </button>
          )}
        </div>
      ) : (
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p, i) => {
            const catLabel = PROJECT_CATEGORIES.find((c) => c.id === p.category)?.label;
            const issueCount = p.open_issue_count ?? p.issues.length;
            const goodFirstCount = p.good_first_issue_count ?? p.issues.filter((iss) => iss.good_first_issue).length;

            return (
              <article
                key={p.slug}
                className="enter group flex flex-col rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-slate-400"
                style={{ '--delay': `${i * 0.04}s` } as CSSProperties}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-ink">{catLabel} · {DIFFICULTY_LABEL[p.difficulty]}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        p.status === 'Butuh kontributor' ? 'bg-emerald-500' : 'bg-slate-400'
                      }`}
                    />
                    {p.status}
                  </span>
                </div>

                <Link to={`/projects/${p.slug}`} className="mt-3.5 block">
                  <h2 className="text-lg font-bold text-ink transition-colors group-hover:text-brand-600">{p.name}</h2>
                  <p className="mt-0.5 font-mono text-xs text-slate-500">{p.full_name}</p>
                </Link>

                <p className="mt-2.5 flex-1 text-[15px] leading-relaxed text-slate-600">{p.summary}</p>

                {/* Ringkasan issue & stack sebagai baris tipografi bersih */}
                <div className="mt-4 space-y-1.5 border-t border-line pt-3.5 text-xs">
                  <p className="flex items-center gap-1.5 text-slate-600">
                    <IssueIcon size={14} className="text-brand-600" />
                    <span className="font-semibold text-ink">{issueCount} issue terbuka</span>
                    {goodFirstCount > 0 && <span className="text-emerald-700">({goodFirstCount} good first)</span>}
                    <span className="ml-auto font-mono text-[11px] text-slate-500">~{p.estimated_effort_hours} jam</span>
                  </p>
                  <p className="font-mono text-[11px] text-slate-500">{p.tech_stack.join(' · ')}</p>
                </div>

                <div className="mt-4 flex items-center justify-between text-sm font-semibold">
                  <a
                    href={p.github_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-slate-600 hover:text-ink"
                  >
                    <GitHubIcon size={15} /> Repo
                  </a>
                  <Link
                    to={`/projects/${p.slug}`}
                    className="inline-flex items-center gap-1 text-brand-600 hover:text-brand-700"
                  >
                    Lihat issue <ArrowRightIcon size={15} className="transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
