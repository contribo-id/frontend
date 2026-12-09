import { useEffect, useState } from 'react';
import { Link } from '../../lib/router';
import Footer from '../landing/components/Footer';
import { ChatIcon } from '../landing/components/Icons';
import Navbar from '../landing/components/Navbar';
import AskMaintainerPanel from './components/AskMaintainerPanel';
import IssueList from './components/IssueList';
import ProjectHeader from './components/ProjectHeader';
import ProjectInfo from './components/ProjectInfo';
import StartChecklist from './components/StartChecklist';
import { getProjectDetail } from './data';

/**
 * Halaman detail project (/projects/:slug).
 * Desktop: konten di kiri, panel "Tanya maintainer" menempel di kanan.
 * Mobile: panel dibuka lewat tombol mengambang sebagai sheet dari bawah.
 */
export default function ProjectDetailPage({ slug }: { slug: string }) {
  const project = getProjectDetail(slug);
  const [sheetOpen, setSheetOpen] = useState(false);
  // getProjectDetail membuat objek baru tiap render; pakai nama (string) sebagai dependency effect.
  const projectName = project?.name;

  // Judul tab mengikuti project; judul asli dipulihkan saat kembali ke landing.
  useEffect(() => {
    const previous = document.title;
    document.title = projectName ? `${projectName} · Contribo` : 'Project tidak ditemukan · Contribo';
    return () => {
      document.title = previous;
    };
  }, [projectName]);

  // Sheet mobile: tutup dengan Esc dan kunci scroll halaman di belakangnya.
  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setSheetOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [sheetOpen]);

  if (!project) {
    return (
      <div className="font-sans text-ink antialiased">
        <Navbar onLanding={false} />
        <main className="mx-auto max-w-xl px-5 py-24 text-center">
          <p className="font-mono text-sm text-slate-500">404</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Project tidak ditemukan</h1>
          <p className="mt-3 text-slate-600">Mungkin namanya berubah atau project sudah tidak aktif.</p>
          <Link to="/#projects" className="mt-8 inline-block rounded-xl bg-ink px-5 py-3 font-semibold text-white hover:bg-brand-600">Lihat semua project</Link>
        </main>
      </div>
    );
  }

  return (
    <div className="font-sans text-ink antialiased">
      <Navbar onLanding={false} />

      <main className="bg-paper">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 py-10 lg:grid-cols-[minmax(0,1fr)_370px] lg:py-12">
          <div className="min-w-0 space-y-12">
            <ProjectHeader project={project} />
            <IssueList slug={project.slug} issues={project.issues} />
            <StartChecklist steps={project.contributionSteps} />
            <ProjectInfo project={project} />
          </div>

          {/* Sidebar desktop: menempel saat halaman digulir */}
          <aside className="hidden lg:block" aria-label="Tanya maintainer">
            <div className="sticky top-24 h-[calc(100vh-7.5rem)] min-h-[480px]">
              <AskMaintainerPanel project={project} />
            </div>
          </aside>
        </div>
      </main>

      <Footer />

      {/* Mobile: tombol mengambang + sheet */}
      <button
        onClick={() => setSheetOpen(true)}
        className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-brand-600 lg:hidden"
        aria-haspopup="dialog"
      >
        <ChatIcon size={18} /> Tanya maintainer
      </button>

      {sheetOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Tanya maintainer">
          <div className="absolute inset-0 bg-ink/40 [animation:enter_.2s_ease_both]" onClick={() => setSheetOpen(false)} />
          <div className="sheet-up absolute inset-x-0 bottom-0 h-[85vh] p-2">
            <AskMaintainerPanel project={project} onClose={() => setSheetOpen(false)} />
          </div>
        </div>
      )}
    </div>
  );
}
