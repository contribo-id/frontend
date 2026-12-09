import { useState } from 'react';
import ClosingCta from './components/ClosingCta';
import DiscussionShowcase from './components/DiscussionShowcase';
import Footer from './components/Footer';
import Hero from './components/Hero';
import Navbar from './components/Navbar';
import PortfolioMachine from './components/PortfolioMachine';
import ProjectDirectory from './components/ProjectDirectory';
import ValueBlock from './components/ValueBlock';
import WorkflowShowcase from './components/WorkflowShowcase';
import { THREADS } from './data';

/**
 * Halaman landing. Datanya masih contoh (lihat ./data.ts).
 * State thread forum diangkat ke sini supaya tautan "Diskusi" di kartu project
 * bisa membuka thread project terkait di blok diskusi.
 */
export default function LandingPage() {
  const [activeThread, setActiveThread] = useState(0);

  const openDiscussion = (projectSlug: string) => {
    const index = THREADS.findIndex((t) => t.project === projectSlug);
    if (index >= 0) setActiveThread(index);
  };

  return (
    <div className="font-sans text-ink antialiased">
      <Navbar />
      <main>
        <Hero />
        <ProjectDirectory onOpenDiscussion={openDiscussion} />
        <section id="how-it-works" className="scroll-mt-16 border-t border-line">
          <div className="mx-auto max-w-6xl space-y-24 px-5 py-20 md:space-y-32 md:py-24">
            <WorkflowShowcase />
            <DiscussionShowcase activeThread={activeThread} onSelectThread={setActiveThread} />
          </div>
        </section>
        <PortfolioMachine />
        <ValueBlock />
        <ClosingCta />
      </main>
      <Footer />
    </div>
  );
}
