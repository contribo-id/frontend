import { useEffect } from 'react';
import type { AuthUser } from '../auth/types';
import type { ProjectRecord } from '../projects/types';
import ClosingCta from './components/ClosingCta';
import DiscussionShowcase from './components/DiscussionShowcase';
import FaqSection from './components/FaqSection';
import Footer from './components/Footer';
import Hero from './components/Hero';
import Navbar from './components/Navbar';
import PortfolioMachine from './components/PortfolioMachine';
import ProjectDirectory from './components/ProjectDirectory';
import ValueBlock from './components/ValueBlock';
import WorkflowShowcase from './components/WorkflowShowcase';

interface Props {
  user?: AuthUser | null;
  onLogout?: () => void;
  projects?: ProjectRecord[];
  projectsLoading?: boolean;
}

/**
 * Halaman landing. Daftar project berasal dari API dan tidak ada lagi konten contoh.
 * Project yang dibuka dari tautan `/#projects` tetap mendapat posisi scroll yang benar.
 */
export default function LandingPage({ user = null, onLogout, projects = [], projectsLoading = false }: Props) {
  useEffect(() => {
    const hash = window.location.hash.replace('#', '');
    if (!hash) return;
    // Tunggu satu frame agar section hasil render sudah punya tinggi yang benar.
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(hash)?.scrollIntoView({ block: 'start' });
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);

  return (
    <div className="font-sans text-ink antialiased">
      <Navbar user={user} onLogout={onLogout} />
      <main>
        <Hero />
        <ProjectDirectory projects={projects} loading={projectsLoading} />
        <section id="how-it-works" className="scroll-mt-16 border-t border-line">
          <div className="mx-auto max-w-6xl space-y-24 px-5 py-20 md:space-y-32 md:py-24">
            <WorkflowShowcase />
            <DiscussionShowcase />
          </div>
        </section>
        <PortfolioMachine />
        <ValueBlock />
        <FaqSection />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
