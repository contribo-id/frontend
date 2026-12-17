import { useEffect, useState } from 'react';
import type { AuthUser } from '../auth/types';
import { CheckIcon, GitHubIcon } from '../landing/components/Icons';
import { api, ensureCsrfCookie, extractApiError } from '../../lib/api';
import { Link } from '../../lib/router';

interface LearningModule {
  slug: string;
  position: number;
  title: string;
  duration: string;
  summary: string;
  body: string[];
  example_pr_url: string | null;
  video_url: string | null;
}

interface MarkdownTemplate {
  id: string;
  title: string;
  usage: string;
  content: string;
}

interface ApiLearningModule {
  slug: string;
  title: string;
  summary: string;
  position: number;
  body?: string;
  example_pr_url?: string | null;
  video_url?: string | null;
}

interface ApiTemplate {
  id?: string | number;
  slug?: string;
  name?: string;
  title?: string;
  body?: string;
  content?: string;
  usage?: string;
  description?: string;
}

interface Props {
  user: AuthUser | null;
}

/**
 * Halaman Modul Belajar & Template (`/learn`).
 * Selaras dengan PRD F17 & API Contract (`GET /api/v1/learning/modules`,
 * `GET /api/v1/templates`, `PUT /api/v1/me/learning/{slug}`).
 */
export default function LearnPage({ user }: Props) {
  const [tab, setTab] = useState<'modules' | 'templates'>('modules');
  const [modules, setModules] = useState<LearningModule[]>([]);
  const [templates, setTemplates] = useState<MarkdownTemplate[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [completed, setCompleted] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  // Muat modul dan template sekaligus; tidak ada konten cadangan di frontend.
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);
    Promise.all([
      api.get<{ data: ApiLearningModule[] }>('/api/v1/learning/modules'),
      api.get<{ data: ApiTemplate[] }>('/api/v1/templates'),
    ])
      .then(([moduleRes, templateRes]) => {
        if (!active) return;
        const mapped: LearningModule[] = (moduleRes.data.data ?? []).map((m, idx) => ({
          slug: m.slug,
          position: m.position ?? idx + 1,
          title: m.title,
          duration: '5–8 menit',
          summary: m.summary,
          body: m.body ? m.body.split(/\n{2,}/) : [],
          example_pr_url: m.example_pr_url ?? null,
          video_url: m.video_url ?? null,
        }));
        setModules(mapped);
        setSelectedSlug((prev) => (mapped.some((m) => m.slug === prev) ? prev : mapped[0]?.slug ?? ''));

        const mappedTemplates: MarkdownTemplate[] = (templateRes.data.data ?? []).map((t, idx) => ({
          id: String(t.id ?? t.slug ?? t.name ?? idx),
          title: t.title ?? t.name ?? `Template ${idx + 1}`,
          usage: t.usage ?? t.description ?? 'Template resmi Contribo.',
          content: t.content ?? t.body ?? '',
        }));
        setTemplates(mappedTemplates.filter((t) => t.content.trim().length > 0));
      })
      .catch((err) => {
        if (!active) return;
        setModules([]);
        setTemplates([]);
        setLoadError(extractApiError(err, 'Modul belajar belum bisa dimuat.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  // Muat detail isi modul saat dipilih (`GET /api/v1/learning/modules/{slug}`).
  useEffect(() => {
    if (!selectedSlug) return;
    let active = true;
    api
      .get<{ data: { slug: string; body?: string; example_pr_url?: string | null; video_url?: string | null } }>(
        `/api/v1/learning/modules/${encodeURIComponent(selectedSlug)}`,
      )
      .then((res) => {
        if (!active || !res.data.data?.body) return;
        const detail = res.data.data;
        setModules((prev) =>
          prev.map((m) =>
            m.slug === detail.slug
              ? {
                  ...m,
                  body: detail.body!.split(/\n{2,}/),
                  example_pr_url: detail.example_pr_url ?? m.example_pr_url,
                  video_url: detail.video_url ?? m.video_url,
                }
              : m,
          ),
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [selectedSlug]);

  // Muat progres modul yang sudah diselesaikan pengguna (`GET /api/v1/me/learning`).
  useEffect(() => {
    if (!user) {
      setCompleted([]);
      return;
    }
    let active = true;
    api
      .get<{ data: string[] }>('/api/v1/me/learning')
      .then((res) => {
        if (active && Array.isArray(res.data.data)) setCompleted(res.data.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  const activeModule = modules.find((m) => m.slug === selectedSlug) ?? modules[0];

  const markCompleted = async (slug: string) => {
    if (!user || completed.includes(slug)) return;
    setCompleted((prev) => [...prev, slug]);
    try {
      await ensureCsrfCookie();
      await api.put(`/api/v1/me/learning/${encodeURIComponent(slug)}`);
    } catch {
      // Tetap jaga UI responsif bila user belum onboarding.
    }
  };

  const copyTemplate = async (tpl: MarkdownTemplate) => {
    try {
      await navigator.clipboard.writeText(tpl.content);
      setCopiedId(tpl.id);
      window.setTimeout(() => setCopiedId(null), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-5 py-10 md:py-14">
      <div className="border-b border-line pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">Panduan & Template</p>
        <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink sm:text-3xl">
          Belajar alur kontribusi open source.
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
          Bacaan singkat Bahasa Indonesia untuk membantu kamu dari klaim issue pertama sampai PR di-merge dan terverifikasi.
        </p>

        <div className="mt-6 flex items-center justify-between gap-4">
          <div className="flex gap-6 text-sm font-semibold" role="tablist" aria-label="Bagian belajar">
            {([
              ['modules', `Modul belajar (${modules.length})`],
              ['templates', `Template Issue & PR (${templates.length})`],
            ] as const).map(([id, label]) => {
              const on = tab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => setTab(id)}
                  className={`relative pb-1 transition-colors ${on ? 'text-brand-700' : 'text-slate-500 hover:text-ink'}`}
                >
                  {label}
                  {on && <span className="absolute inset-x-0 -bottom-6 h-0.5 bg-brand-600" aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          {user && tab === 'modules' && (
            <span className="font-mono text-xs text-slate-500">
              Progresmu: <strong className="text-ink">{completed.length}/{modules.length}</strong> selesai
            </span>
          )}
        </div>
      </div>

      {tab === 'modules' ? (
        loading ? (
          <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]" aria-label="Memuat modul">
            <div className="h-72 animate-pulse rounded-2xl border border-line bg-white" />
            <div className="h-96 animate-pulse rounded-2xl border border-line bg-white" />
          </div>
        ) : modules.length === 0 || !activeModule ? (
          <div className="mt-8 rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
            <p className="text-base font-bold text-ink">Belum ada modul belajar.</p>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
              {loadError ?? 'Admin belum menerbitkan modul. Modul yang dipublikasikan akan tampil di sini.'}
            </p>
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="mt-5 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-600"
            >
              Coba muat ulang
            </button>
          </div>
        ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
          {/* Daftar modul di kiri */}
          <nav aria-label="Daftar modul belajar" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white self-start">
            {modules.map((m) => {
              const on = m.slug === activeModule.slug;
              const isDone = user !== null && completed.includes(m.slug);
              return (
                <button
                  key={m.slug}
                  type="button"
                  onClick={() => setSelectedSlug(m.slug)}
                  className={`flex w-full items-start gap-3 p-4 text-left transition ${
                    on ? 'bg-brand-50/70' : 'hover:bg-paper'
                  }`}
                >
                  <span
                    className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full font-mono text-xs font-bold ${
                      isDone
                        ? 'bg-brand-600 text-white'
                        : on
                          ? 'bg-ink text-white'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {isDone ? <CheckIcon size={13} strokeWidth={2.5} /> : m.position}
                  </span>
                  <div className="min-w-0">
                    <p className={`text-sm font-bold leading-snug ${on ? 'text-brand-700' : 'text-ink'}`}>
                      {m.title}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-slate-500">{m.duration}</p>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Isi modul aktif di kanan */}
          <article className="rounded-2xl border border-line bg-white p-6 sm:p-8">
            <p className="font-mono text-xs text-slate-500">
              Modul {activeModule.position} dari {modules.length} · {activeModule.duration}
            </p>
            <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">{activeModule.title}</h2>
            <p className="mt-2 text-sm text-slate-600">{activeModule.summary}</p>

            <div className="mt-6 space-y-4 border-t border-line pt-6 text-[15px] leading-relaxed text-slate-700">
              {activeModule.body.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
              ))}
            </div>

            {activeModule.video_url && (
              <p className="mt-6">
                <a
                  href={activeModule.video_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-xs font-semibold text-ink hover:border-slate-400"
                >
                  ▶ Tonton video penjelasan
                </a>
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
              {activeModule.example_pr_url ? (
                <a
                  href={activeModule.example_pr_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-ink"
                >
                  <GitHubIcon size={15} /> Lihat contoh PR di GitHub
                </a>
              ) : (
                <span />
              )}

              {user ? (
                <button
                  type="button"
                  disabled={completed.includes(activeModule.slug)}
                  onClick={() => markCompleted(activeModule.slug)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                    completed.includes(activeModule.slug)
                      ? 'border border-brand-200 bg-brand-50 text-brand-700'
                      : 'bg-ink text-white hover:bg-brand-600'
                  }`}
                >
                  <CheckIcon size={14} />
                  {completed.includes(activeModule.slug) ? 'Sudah selesai' : 'Tandai selesai'}
                </button>
              ) : (
                <Link to="/login" className="text-xs font-semibold text-brand-600 hover:underline">
                  Masuk untuk menyimpan progres belajarmu
                </Link>
              )}
            </div>
          </article>
        </div>
        )
      ) : templates.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
          <p className="text-base font-bold text-ink">Belum ada template.</p>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">
            {loadError ?? 'Template issue dan pull request belum diterbitkan admin.'}
          </p>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {templates.map((tpl) => (
            <section key={tpl.id} className="flex flex-col rounded-2xl border border-line bg-white p-6">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-ink">{tpl.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">{tpl.usage}</p>
                </div>
                <button
                  type="button"
                  onClick={() => copyTemplate(tpl)}
                  className="shrink-0 rounded-lg border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink transition hover:border-slate-400"
                >
                  {copiedId === tpl.id ? 'Disalin' : 'Salin'}
                </button>
              </div>
              <pre className="mt-4 flex-1 overflow-x-auto rounded-xl bg-paper p-4 font-mono text-xs leading-relaxed text-slate-700">
                <code>{tpl.content}</code>
              </pre>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
