import { useEffect, useState } from 'react';
import type { AuthUser } from '../auth/types';
import { CheckIcon, GitHubIcon } from '../landing/components/Icons';
import { GITHUB_ORG_URL } from '../landing/data';
import { api, ensureCsrfCookie } from '../../lib/api';
import { Link } from '../../lib/router';

interface LearningModule {
  slug: string;
  position: number;
  title: string;
  duration: string;
  summary: string;
  body: string[];
  example_pr_url: string;
}

interface MarkdownTemplate {
  id: string;
  title: string;
  usage: string;
  content: string;
}

const MODULES: LearningModule[] = [
  {
    slug: 'memilih-dan-klaim-issue',
    position: 1,
    title: 'Memilih dan mengklaim issue pertama',
    duration: '5 menit',
    summary: 'Cara membaca label bidang, level, dan aturan batas 2 klaim aktif selama 7 hari.',
    body: [
      'Mulailah dari issue berlabel `good first issue` pada proyek yang bidangnya kamu minati. Baca deskripsi masalah dan komentar sebelumnya agar tidak salah arah.',
      'Klik tombol Ambil Issue di halaman proyek Contribo. Sistem memberi waktu 7 hari dan membatasi maksimal 2 klaim aktif per orang supaya issue tidak macet.',
      'Jika ternyata berhalangan, lepas klaimnya lebih awal agar mahasiswa lain bisa langsung melanjutkan.',
    ],
    example_pr_url: `${GITHUB_ORG_URL}/kantin-kampus/pull/42`,
  },
  {
    slug: 'fork-branch-dan-commit-rapi',
    position: 2,
    title: 'Fork repo, buat branch, dan tulis commit yang jelas',
    duration: '8 menit',
    summary: 'Alur Git standar tim engineering: jangan pernah commit langsung ke branch main.',
    body: [
      'Fork repositori dari organisasi `github.com/contribo-id` ke akun GitHub-mu, lalu clone hasil fork tersebut ke komputer lokal.',
      'Buat branch baru dengan nama yang menjelaskan perubahan, misalnya `fix/dark-mode-card` atau `feat/filter-harga`.',
      'Pisahkan perubahan seperlunya saja. Hindari mengubah file atau spasi yang tidak berkaitan dengan issue agar diff PR mudah dibaca maintainer.',
    ],
    example_pr_url: `${GITHUB_ORG_URL}/commit-helper/pull/8`,
  },
  {
    slug: 'membuka-pull-request-bermakna',
    position: 3,
    title: 'Membuka Pull Request yang siap direview',
    duration: '7 menit',
    summary: 'Struktur deskripsi PR, menautkan issue dengan Closes #nomor, dan melampirkan bukti uji.',
    body: [
      'Tulis ringkasan singkat tentang apa yang diubah dan mengapa. Sertakan `Closes #<nomor-issue>` di deskripsi PR agar GitHub dan Contribo otomatis menautkannya.',
      'Untuk perubahan tampilan (UI), selalu sertakan screenshot sebelum dan sesudah. Untuk perubahan logika/API, jelaskan cara mengujinya atau sertakan unit test.',
      'Pastikan semua pemeriksaan otomatis (lint, typecheck, test) hijau sebelum meminta review.',
    ],
    example_pr_url: `${GITHUB_ORG_URL}/kit-ui/pull/18`,
  },
  {
    slug: 'menghadapi-review-dan-label-valid',
    position: 4,
    title: 'Menanggapi komentar review & syarat label contribo:valid',
    duration: '6 menit',
    summary: 'Revisi adalah bagian normal dari kolaborasi open source, bukan tanda gagal.',
    body: [
      'Maintainer menargetkan review pertama dalam 72 jam. Jika ada status `changes_requested`, baca komentarnya pelan-pelan dan push commit perbaikan di branch yang sama.',
      'Setelah di-merge, maintainer menilai apakah kontribusi benar-benar menyelesaikan masalah secara bermakna lalu memberi label `contribo:valid`.',
      'PR yang hanya mengubah typo kecil atau spasi tanpa konteks akan diberi label `contribo:invalid` dan tidak masuk ke portofolio publik.',
    ],
    example_pr_url: `${GITHUB_ORG_URL}/cek-hoaks/pull/17`,
  },
];

const TEMPLATES: MarkdownTemplate[] = [
  {
    id: 'pr',
    title: 'Template Pull Request',
    usage: 'Salin saat membuka PR baru di repositori contribo-id.',
    content: `## Ringkasan perubahan
Jelaskan secara singkat apa yang diubah dan alasannya.

Closes #<nomor-issue>

## Cara menguji
1. Jalankan \`npm run dev\` (atau perintah lokal proyek)
2. Buka halaman/endpoint terkait
3. Pastikan perilaku sesuai kriteria issue

## Bukti / Screenshot (jika ada perubahan UI)
<!-- Tempel screenshot sebelum & sesudah di sini -->`,
  },
  {
    id: 'issue',
    title: 'Template Laporan Bug / Issue',
    usage: 'Dipakai maintainer atau kontributor saat mengusulkan perbaikan.',
    content: `## Masalah
Jelaskan perilaku yang terjadi saat ini dan perilaku yang diharapkan.

## Langkah reproduksi
1. Buka ...
2. Klik ...
3. Terjadi error ...

## Kriteria selesai
- [ ] Perilaku sesuai harapan
- [ ] Tidak memunculkan error di console / test lolos`,
  },
];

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
  const [modules, setModules] = useState<LearningModule[]>(MODULES);
  const [selectedSlug, setSelectedSlug] = useState<string>(MODULES[0].slug);
  const [completed, setCompleted] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Muat daftar modul belajar dari backend (`GET /api/v1/learning/modules`).
  useEffect(() => {
    let active = true;
    api
      .get<{ data: { slug: string; title: string; summary: string; position: number; body?: string; example_pr_url?: string | null }[] }>(
        '/api/v1/learning/modules',
      )
      .then((res) => {
        if (!active || !res.data.data?.length) return;
        const mapped: LearningModule[] = res.data.data.map((m, idx) => ({
          slug: m.slug,
          position: m.position ?? idx + 1,
          title: m.title,
          duration: '5–8 menit',
          summary: m.summary,
          body: m.body ? m.body.split(/\n{2,}/) : [m.summary],
          example_pr_url: m.example_pr_url ?? GITHUB_ORG_URL,
        }));
        setModules(mapped);
        setSelectedSlug(mapped[0].slug);
      })
      .catch(() => {
        // Fallback ke modul bawaan bila API tidak dapat dijangkau.
      });
    return () => {
      active = false;
    };
  }, []);

  // Muat detail isi modul saat dipilih (`GET /api/v1/learning/modules/{slug}`).
  useEffect(() => {
    let active = true;
    api
      .get<{ data: { slug: string; body?: string; example_pr_url?: string | null } }>(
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
              ['templates', `Template Issue & PR (${TEMPLATES.length})`],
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

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
              <a
                href={activeModule.example_pr_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-ink"
              >
                <GitHubIcon size={15} /> Lihat contoh PR di GitHub
              </a>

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
      ) : (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {TEMPLATES.map((tpl) => (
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
