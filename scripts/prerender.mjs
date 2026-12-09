/**
 * Prerender landing page ke dist/index.html (dijalankan oleh `npm run build`).
 *
 * Urutan build: vite build (client) → vite build --ssr src/entry-server.tsx → script ini.
 * Script ini mengambil HTML landing dari bundle SSR, menyisipkannya ke <div id="root">,
 * lalu menghapus folder bundle SSR karena tidak ikut di-deploy.
 */
import { readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const indexPath = `${root}dist/index.html`;
const ssrDir = `${root}dist-ssr`;
const EMPTY_ROOT = '<div id="root"></div>';

const { renderLanding } = await import(pathToFileURL(`${ssrDir}/entry-server.js`).href);
const template = await readFile(indexPath, 'utf8');

if (!template.includes(EMPTY_ROOT)) {
  throw new Error(`prerender: ${EMPTY_ROOT} tidak ditemukan di dist/index.html`);
}

const html = renderLanding();
await writeFile(indexPath, template.replace(EMPTY_ROOT, `<div id="root">${html}</div>`));
await rm(ssrDir, { recursive: true, force: true });

console.log(`prerender: landing page ditulis ke dist/index.html (${(html.length / 1024).toFixed(1)} KB HTML)`);
