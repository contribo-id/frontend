/// <reference types="vite/client" />

// Semua variabel VITE_* ikut terkirim ke browser: jangan isi dengan secret.
interface ImportMetaEnv {
  readonly VITE_API_URL?: string;
  readonly VITE_SENTRY_DSN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
