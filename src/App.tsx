import { usePathname } from './lib/router';
import LandingPage from './features/landing/LandingPage';
import ProjectDetailPage from './features/project-detail/ProjectDetailPage';

/** Daftar route: "/" landing, "/projects/:slug" detail project. Path lain jatuh ke landing. */
export default function App() {
  const path = usePathname();
  const detail = path.match(/^\/projects\/([a-z0-9-]+)\/?$/);

  if (detail) return <ProjectDetailPage key={detail[1]} slug={detail[1]} />;
  return <LandingPage />;
}
