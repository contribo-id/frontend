import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import './index.css';
import App from './App';

const container = document.getElementById('root')!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);

// Hasil build produksi: dist/index.html sudah berisi HTML landing (scripts/prerender.mjs).
// Di "/" HTML itu dilanjutkan (hydrate). Di halaman lain HTML landing dibuang dulu,
// lalu aplikasi dirender dari awal. Di dev server #root selalu kosong.
if (window.location.pathname === '/' && container.hasChildNodes()) {
  hydrateRoot(container, app);
} else {
  container.replaceChildren();
  document.documentElement.classList.remove('non-landing-route');
  createRoot(container).render(app);
}
