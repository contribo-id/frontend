/**
 * Entry untuk prerender saat build (bukan untuk browser).
 *
 * scripts/prerender.mjs memanggil renderLanding() lalu menaruh hasilnya di
 * dist/index.html, supaya landing page sudah berisi teks sebelum JavaScript jalan
 * (crawler seperti Bingbot dan bot AI sering tidak menjalankan JS).
 * Pohon komponennya harus sama persis dengan main.tsx agar hydrateRoot bisa
 * melanjutkan HTML ini tanpa merender ulang.
 */
import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App from './App';

export function renderLanding(): string {
  // Di server tidak ada `window`, jadi usePathname() bernilai "/" dan App merender LandingPage.
  return renderToString(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
