import { useMemo, useState } from 'react';
import { MOCK_PROJECTS } from '../projects/mockData';
import {
  DIFFICULTY_LABEL,
  PROJECT_CATEGORIES,
  type DifficultyLevel,
  type ProjectCategory,
} from '../projects/types';
import { Link, navigate } from '../../lib/router';
import type { AuthUser } from './types';

interface Props {
  user: AuthUser | null;
  onSavePreferences: (
    patch: Pick<AuthUser, 'areas' | 'level' | 'profile_public'> & { consent?: boolean },
  ) => Promise<void>;
}

const AREA_DESCRIPTIONS: Record<ProjectCategory, string> = {
  web: 'Frontend React/TypeScript, REST API Laravel, dan integrasi web.',
  mobile: 'Aplikasi Android/iOS dengan Flutter dan pengelolaan data lokal.',
  uiux: 'Komponen antarmuka, design system, kontras, dan aksesibilitas.',
  'data-ai': 'Pembersihan dataset, notebook evaluasi, NLP, dan computer vision.',
  devops: 'CI/CD, GitHub Actions, Docker, dan otomasi pemeriksaan repo.',
  tools: 'CLI kecil, linter, dan skrip pembantu alur kerja developer.',
};

const LEVELS: { id: DifficultyLevel; title: string; desc: string }[] = [
  { id: 'beginner', title: 'Pemula', desc: 'Baru mulai berkontribusi; prioritaskan good first issue yang jelas ruang lingkupnya.' },
  { id: 'intermediate', title: 'Menengah', desc: 'Sudah nyaman dengan Git & PR; siap mengerjakan fitur kecil, validasi, dan test.' },
  { id: 'advanced', title: 'Lanjut', desc: 'Terbiasa membaca codebase besar, refactor, dan arsitektur lintas modul.' },
];

/**
 * Halaman Onboarding & Preferensi Bidang (`/onboarding`).
 * Selaras dengan `PATCH /api/v1/me`: memilih 1–2 bidang minat, tingkat kesulitan,
 * dan pengaturan visibilitas profil publik.
 */
export default function OnboardingPage({ user, onSavePreferences }: Props) {
  const [areas, setAreas] = useState<ProjectCategory[]>(user?.areas.length ? user.areas : ['web']);
  const [level, setLevel] = useState<DifficultyLevel>(user?.level ?? 'beginner');
  const [profilePublic, setProfilePublic] = useState<boolean>(user?.profile_public ?? true);
  const [consent, setConsent] = useState<boolean>(user?.onboarded ?? false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matchingIssueCount = useMemo(() => {
    return MOCK_PROJECTS.filter((p) => areas.includes(p.category)).reduce(
      (sum, p) => sum + p.issues.filter((iss) => iss.claimed_by === null).length,
      0,
    );
  }, [areas]);

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-5 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-ink">Masuk dulu untuk mengatur bidang minat.</h1>
        <Link
          to="/login"
          className="mt-5 inline-block rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
        >
          Masuk dengan GitHub
        </Link>
      </div>
    );
  }

  const toggleArea = (area: ProjectCategory) => {
    setError(null);
    setAreas((prev) => {
      if (prev.includes(area)) return prev.filter((a) => a !== area);
      if (prev.length >= 2) {
        setError('Pilih maksimal 2 bidang agar rekomendasi issue tetap fokus.');
        return prev;
      }
      return [...prev, area];
    });
  };

  const handleSave = async () => {
    if (areas.length === 0) {
      setError('Pilih minimal 1 bidang minat sebelum melanjutkan.');
      return;
    }
    if (!user.onboarded && !consent) {
      setError('Centang persetujuan kebijakan privasi dulu untuk menyelesaikan onboarding.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSavePreferences({
        areas,
        level,
        profile_public: profilePublic,
        ...(user.onboarded ? {} : { consent: true }),
      });
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan preferensi.');
    } finally {
      setSaving(false);
    }
  };

  const selectableCategories = PROJECT_CATEGORIES.filter(
    (c): c is { id: ProjectCategory; label: string } => c.id !== 'all',
  );

  return (
    <div className="mx-auto max-w-3xl px-5 py-12 md:py-16">
      <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">
        {user.onboarded ? 'Preferensi akun' : 'Langkah awal · 1 menit'}
      </p>
      <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-ink">
        Pilih bidang minat dan levelmu.
      </h1>
      <p className="mt-2.5 text-[15px] leading-relaxed text-slate-600">
        Kami memakai pilihan ini untuk menyaring rekomendasi issue di dashboard. Bisa diubah kapan saja.
      </p>

      {/* 1. Bidang minat */}
      <section className="mt-8">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-bold text-ink">1. Bidang minat (pilih 1–2)</h2>
          <span className="font-mono text-xs text-slate-500">{areas.length}/2 dipilih</span>
        </div>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {selectableCategories.map((cat) => {
            const selected = areas.includes(cat.id);
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleArea(cat.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  selected
                    ? 'border-brand-600 bg-brand-50/70'
                    : 'border-line bg-white hover:border-slate-400'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-ink">{cat.label}</span>
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      selected ? 'bg-brand-600' : 'border border-slate-300 bg-white'
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{AREA_DESCRIPTIONS[cat.id]}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Level */}
      <section className="mt-8">
        <h2 className="text-sm font-bold text-ink">2. Tingkat kenyamanan saat ini</h2>
        <div className="mt-3 divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
          {LEVELS.map((item) => {
            const on = level === item.id;
            return (
              <label
                key={item.id}
                className={`flex cursor-pointer items-start gap-3 p-4 transition ${on ? 'bg-brand-50/50' : 'hover:bg-paper'}`}
              >
                <input
                  type="radio"
                  name="level"
                  checked={on}
                  onChange={() => setLevel(item.id)}
                  className="mt-1 h-4 w-4 accent-brand-600"
                />
                <div>
                  <p className="text-sm font-bold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">{item.desc}</p>
                </div>
              </label>
            );
          })}
        </div>
      </section>

      {/* 3. Visibilitas profil publik & persetujuan privasi */}
      <section className="mt-8 space-y-3">
        <div className="rounded-xl border border-line bg-white p-4">
          <label className="flex cursor-pointer items-start justify-between gap-4">
            <div>
              <p className="text-sm font-bold text-ink">
                Tampilkan portofolio publik (<span className="font-mono font-semibold">contribo.id/u/{user.login}</span>)
              </p>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                Izinkan rekruter membuka daftar PR terverifikasimu tanpa login. Kamu tetap bisa menyembunyikan PR tertentu satu per satu.
              </p>
            </div>
            <input
              type="checkbox"
              checked={profilePublic}
              onChange={(e) => setProfilePublic(e.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 rounded accent-brand-600"
            />
          </label>
        </div>

        {!user.onboarded && (
          <div className="rounded-xl border border-line bg-white p-4">
            <label className="flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-slate-700">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  if (e.target.checked) setError(null);
                }}
                className="mt-0.5 h-4 w-4 shrink-0 rounded accent-brand-600"
              />
              <span>
                Saya menyetujui kebijakan privasi Contribo bahwa PR berlabel <span className="font-mono text-ink">contribo:valid</span> di
                repositori organisasi dapat ditampilkan pada profil portofolio publik saya (bisa diubah atau dihapus kapan saja).
              </span>
            </label>
          </div>
        )}
      </section>

      {error && (
        <p role="alert" className="mt-4 text-xs font-semibold text-rose-700">
          {error}
        </p>
      )}

      {/* Footer aksi */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <p className="text-xs text-slate-600">
          Ditemukan <span className="font-mono font-bold text-ink">{matchingIssueCount}</span> issue terbuka di bidang pilihanmu (level {DIFFICULTY_LABEL[level]}).
        </p>
        <div className="flex items-center gap-3">
          {user.onboarded && (
            <Link to="/dashboard" className="rounded-lg px-3.5 py-2.5 text-sm font-semibold text-slate-600 hover:text-ink">
              Batal
            </Link>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="rounded-lg bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600 disabled:opacity-50"
          >
            {saving ? 'Menyimpan...' : 'Simpan & buka Dashboard'}
          </button>
        </div>
      </div>
    </div>
  );
}
