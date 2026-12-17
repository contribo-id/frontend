import { useCallback, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import AppShell from './components/AppShell';
import PageShell from './components/PageShell';
import AdminPanelPage from './features/admin/AdminPanelPage';
import AdminLoginPage from './features/auth/AdminLoginPage';
import AuthCallbackPage from './features/auth/AuthCallbackPage';
import LoginPage from './features/auth/LoginPage';
import OnboardingPage from './features/auth/OnboardingPage';
import { mapApiMeToAuthUser, type ApiMeResponse, type AuthUser } from './features/auth/types';
import DashboardPage from './features/dashboard/DashboardPage';
import ForumPage from './features/forum/ForumPage';
import ThreadPage from './features/forum/ThreadPage';
import { AboutPage, ContactPage, PrivacyPage, TermsPage } from './features/info/InfoPages';
import IssueDetailPage from './features/issues/IssueDetailPage';
import { COMMUNITY_URL } from './features/landing/data';
import LandingPage from './features/landing/LandingPage';
import LearnPage from './features/learn/LearnPage';
import MaintainerDashboardPage from './features/maintainer/MaintainerDashboardPage';
import MetricsPage from './features/metrics/MetricsPage';
import NotificationsPage from './features/notifications/NotificationsPage';
import PublicPortfolioPage from './features/portfolio/PublicPortfolioPage';
import ProjectDetailPage from './features/projects/ProjectDetailPage';
import ProjectsCatalogPage from './features/projects/ProjectsCatalogPage';
import type { ProjectCategory, ProjectRecord } from './features/projects/types';
import SettingsPage from './features/settings/SettingsPage';
import StatusPage from './features/status/StatusPage';
import { api, ensureCsrfCookie, extractApiError, fetchAllPages } from './lib/api';
import { Link, navigate, usePathname } from './lib/router';
import { dashboardPath, dashboardRole, isDashboardArea, parseDashboardPath } from './lib/routes';
import { usePageMeta } from './lib/seo';

/**
 * Akar aplikasi: memilih halaman berdasarkan pathname aktif, memeriksa sesi Sanctum
 * lewat `GET /api/v1/me`, dan menyambungkan proyek, akun, maintainer, serta admin ke contribo-api.
 */
export default function App() {
  const pathname = usePathname();
  usePageMeta(pathname);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  /** true selama daftar project pertama masih dimuat; dipakai landing untuk skeleton. */
  const [projectsLoading, setProjectsLoading] = useState(true);
  const [claimedIssueIds, setClaimedIssueIds] = useState<number[]>([]);
  /** true setelah pemeriksaan sesi pertama (`GET /api/v1/me`) selesai, berhasil atau tidak. */
  const [authReady, setAuthReady] = useState(false);

  /** Muat profil pengguna aktif dari cookie sesi Sanctum (`GET /api/v1/me`). */
  const refreshMe = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const res = await api.get<{ data: ApiMeResponse }>('/api/v1/me');
      const mapped = mapApiMeToAuthUser(res.data.data);
      setUser(mapped);

      // Muat klaim issue aktif milik pengguna (`GET /api/v1/me/claims`).
      api
        .get<{ data: { status: string; issue: { id: number } }[] }>('/api/v1/me/claims')
        .then((claimRes) => {
          const activeIds = (claimRes.data.data ?? [])
            .filter((c) => c.status === 'active')
            .map((c) => c.issue.id);
          setClaimedIssueIds(activeIds);
        })
        .catch(() => {});

      return mapped;
    } catch {
      setUser(null);
      setClaimedIssueIds([]);
      return null;
    }
  }, []);

  /** Muat daftar proyek aktif dari backend (`GET /api/v1/projects`). */
  const refreshProjects = useCallback(async () => {
    setProjectsLoading(true);
    try {
      const { rows } = await fetchAllPages<{
          slug: string;
          title: string;
          summary: string;
          category: ProjectCategory;
          difficulty: 'beginner' | 'intermediate' | 'advanced';
          tech_stack: string[];
          estimated_effort_hours: number | null;
          open_issue_count: number;
          good_first_issue_count: number;
          links: { repository: string };
        }>('/api/v1/projects', { per_page: 50 });
      const live: ProjectRecord[] = rows.map((p) => ({
        slug: p.slug,
        name: p.title,
        full_name: (p.links?.repository ?? '').replace(/^https?:\/\/github\.com\//, ''),
        category: p.category,
        difficulty: p.difficulty,
        status: (p.good_first_issue_count ?? 0) > 0 ? 'Butuh kontributor' : 'Aktif',
        is_active: true,
        summary: p.summary,
        description: p.summary,
        tech_stack: p.tech_stack ?? [],
        estimated_effort_hours: p.estimated_effort_hours ?? 0,
        github_url: p.links?.repository ?? '',
        chat_channel: `#${p.slug}`,
        chat_url: COMMUNITY_URL,
        mentoring_hours: '',
        office_hours: '',
        maintainers: [],
        contribution_steps: [],
        issues: [],
        open_issue_count: p.open_issue_count ?? 0,
        good_first_issue_count: p.good_first_issue_count ?? 0,
      }));
      setProjects(live);
    } catch {
      // Backend tidak dapat dijangkau: tampilkan keadaan kosong, bukan data contoh.
      setProjects([]);
    } finally {
      setProjectsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshMe().finally(() => setAuthReady(true));
    refreshProjects();
  }, [refreshMe, refreshProjects]);

  // Rute dashboard per peran; alamat lama (/dashboard, /admin, /maintainer, ...) dialihkan ke /dashboard/{peran}/....
  const currentRole = dashboardRole(user);
  const dashboard = parseDashboardPath(pathname, currentRole);
  useEffect(() => {
    if (!dashboard || !authReady || !user) return;
    const target = dashboardPath(user, dashboard.feature ?? undefined);
    if (pathname.replace(/\/+$/, '') !== target) navigate(target, { replace: true });
  }, [dashboard, authReady, user, pathname]);

  const handleLogout = async () => {
    try {
      await ensureCsrfCookie();
      await api.post('/logout');
    } catch {
      // Tetap bersihkan state lokal bila sesi sudah kedaluwarsa.
    }
    setUser(null);
    if (isDashboardArea(pathname)) {
      navigate('/');
    }
  };

  const handleSavePreferences = async (
    patch: Pick<AuthUser, 'areas' | 'level' | 'profile_public'> & { consent?: boolean },
  ) => {
    try {
      await ensureCsrfCookie();
      const res = await api.patch<{ data: ApiMeResponse }>('/api/v1/me', patch);
      setUser(mapApiMeToAuthUser(res.data.data));
    } catch (err) {
      throw new Error(extractApiError(err, 'Gagal menyimpan preferensi akun.'));
    }
  };

  const handleUpdateAccount = async (patch: Pick<AuthUser, 'profile_public' | 'cv_url'>) => {
    try {
      await ensureCsrfCookie();
      const res = await api.patch<{ data: ApiMeResponse }>('/api/v1/me', {
        profile_public: patch.profile_public,
        cv_url: patch.cv_url ?? null,
      });
      setUser(mapApiMeToAuthUser(res.data.data));
    } catch (err) {
      throw new Error(extractApiError(err, 'Gagal memperbarui pengaturan akun.'));
    }
  };

  const handleDeleteAccount = async (confirmLogin: string) => {
    try {
      await ensureCsrfCookie();
      await api.delete('/api/v1/me', { data: { confirm_login: confirmLogin } });
      setUser(null);
      setClaimedIssueIds([]);
      navigate('/');
    } catch (err) {
      throw new Error(extractApiError(err, 'Gagal menghapus akun.'));
    }
  };

  const handleClaimIssue = async (
    issueId: number,
    isLive: boolean,
  ): Promise<{ ok: boolean; message: string }> => {
    if (claimedIssueIds.includes(issueId)) return { ok: true, message: 'Issue sudah kamu klaim.' };
    if (!isLive) {
      return { ok: false, message: 'Issue belum tersinkron ke backend, jadi belum bisa diklaim.' };
    }

    try {
      await ensureCsrfCookie();
      await api.post(`/api/v1/issues/${issueId}/claim`);
      setClaimedIssueIds((prev) => [...prev, issueId]);
      return { ok: true, message: 'Issue diklaim.' };
    } catch (err) {
      return { ok: false, message: extractApiError(err, 'Gagal mengklaim issue.') };
    }
  };

  const handleReleaseIssue = async (
    issueId: number,
    isLive = false,
  ): Promise<{ ok: boolean; message: string }> => {
    if (!isLive) {
      return { ok: false, message: 'Issue belum tersinkron ke backend, jadi klaim belum bisa dilepas.' };
    }
    try {
      await ensureCsrfCookie();
      await api.delete(`/api/v1/issues/${issueId}/claim`);
      setClaimedIssueIds((prev) => prev.filter((id) => id !== issueId));
      return { ok: true, message: 'Klaim dilepas.' };
    } catch (err) {
      return { ok: false, message: extractApiError(err, 'Gagal melepas klaim.') };
    }
  };

  if (pathname === '/' || pathname === '') {
    return (
      <LandingPage
        user={user}
        onLogout={handleLogout}
        projects={projects}
        projectsLoading={projectsLoading}
      />
    );
  }

  if (pathname === '/auth/callback' || pathname === '/auth/callback/') {
    return (
      <AppShell user={user} onLogout={handleLogout}>
        <AuthCallbackPage onRefreshMe={refreshMe} />
      </AppShell>
    );
  }

  if (pathname === '/login' || pathname === '/login/') {
    const reason = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('reason') : null;
    return (
      <AppShell user={user} onLogout={handleLogout}>
        <LoginPage user={user} errorReason={reason} />
      </AppShell>
    );
  }

  if (pathname === '/admin/login' || pathname === '/admin/login/') {
    return (
      <AppShell user={user} onLogout={handleLogout}>
        <AdminLoginPage user={user} onRefreshMe={refreshMe} />
      </AppShell>
    );
  }

  if (pathname === '/onboarding' || pathname === '/onboarding/') {
    return (
      <AppShell user={user} onLogout={handleLogout}>
        <OnboardingPage user={user} onSavePreferences={handleSavePreferences} />
      </AppShell>
    );
  }

  // Dashboard per peran: /dashboard/{user|admin}[/{fitur}] (alamat lama dialihkan oleh efek di atas).
  if (dashboard) {
    const { role: dashRole, feature } = dashboard;
    const effectiveRole = user ? currentRole : dashRole;
    let page: ReactNode;
    if (feature === 'maintainer') {
      page = <MaintainerDashboardPage user={user} projects={projects} />;
    } else if (feature === 'notifications') {
      page = <NotificationsPage user={user} />;
    } else if (feature === 'settings') {
      page = (
        <SettingsPage user={user} onUpdateAccount={handleUpdateAccount} onDeleteAccount={handleDeleteAccount} />
      );
    } else if (effectiveRole === 'admin') {
      page = <AdminPanelPage user={user} onProjectsChanged={refreshProjects} />;
    } else {
      page = (
        <DashboardPage
          user={user}
          onReleaseIssue={async (id) => {
            await handleReleaseIssue(id, true);
          }}
        />
      );
    }
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        {page}
      </PageShell>
    );
  }

  if (pathname === '/learn' || pathname === '/learn/') {
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        <LearnPage user={user} />
      </PageShell>
    );
  }

  if (pathname === '/forum' || pathname === '/forum/') {
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        <ForumPage projects={projects} loading={projectsLoading} />
      </PageShell>
    );
  }

  if (pathname === '/metrics' || pathname === '/metrics/') {
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        <MetricsPage />
      </PageShell>
    );
  }

  if (pathname === '/status' || pathname === '/status/') {
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        <StatusPage />
      </PageShell>
    );
  }

  const infoPages: Record<string, ComponentType> = {
    '/about': AboutPage,
    '/contact': ContactPage,
    '/privacy': PrivacyPage,
    '/terms': TermsPage,
  };
  const InfoPage = infoPages[pathname.replace(/\/+$/, '')];
  if (InfoPage) {
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        <InfoPage />
      </PageShell>
    );
  }

  if (pathname === '/projects' || pathname === '/projects/') {
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        <ProjectsCatalogPage
          user={user}
          projects={projects}
          claimedIssueIds={claimedIssueIds}
        />
      </PageShell>
    );
  }

  const threadMatch = pathname.match(/^\/threads\/([^/]+)\/?$/);
  if (threadMatch) {
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        <ThreadPage id={decodeURIComponent(threadMatch[1])} user={user} />
      </PageShell>
    );
  }

  const issueMatch = pathname.match(/^\/issues\/([^/]+)\/?$/);
  if (issueMatch) {
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        <IssueDetailPage
          id={decodeURIComponent(issueMatch[1])}
          user={user}
          claimedIssueIds={claimedIssueIds}
          onClaimIssue={handleClaimIssue}
          onReleaseIssue={handleReleaseIssue}
        />
      </PageShell>
    );
  }

  const projectMatch = pathname.match(/^\/projects\/([^/]+)\/?$/);
  if (projectMatch) {
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        <ProjectDetailPage
          slug={decodeURIComponent(projectMatch[1])}
          user={user}
          claimedIssueIds={claimedIssueIds}
          onClaimIssue={handleClaimIssue}
          onReleaseIssue={handleReleaseIssue}
        />
      </PageShell>
    );
  }

  const portfolioMatch = pathname.match(/^\/u\/([^/]+)\/?$/);
  if (portfolioMatch) {
    const username = decodeURIComponent(portfolioMatch[1]);
    return (
      <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
        <PublicPortfolioPage username={username} isOwner={user?.login === username} viewer={user} />
      </PageShell>
    );
  }

  return (
    <PageShell user={user} authReady={authReady} onLogout={handleLogout}>
      <div className="mx-auto max-w-3xl px-5 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-slate-500">404 · Halaman tidak ditemukan</p>
        <h1 className="mt-3 text-2xl font-extrabold text-ink">Halaman yang kamu cari belum ada.</h1>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/" className="rounded-lg bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600">
            Kembali ke Beranda
          </Link>
          <Link to="/projects" className="rounded-lg border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-slate-400">
            Buka Katalog Proyek
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
