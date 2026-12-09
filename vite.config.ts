import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Port 5173 harus tetap, karena backend (CORS + SANCTUM_STATEFUL_DOMAINS)
// di development hanya mengizinkan origin http://localhost:5173.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // host: true agar dev server bisa diakses dari luar container Docker.
  server: { host: true, port: 5173, strictPort: true, watch: { usePolling: true } },
});
