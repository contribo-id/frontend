import axios from 'axios';

/** API produksi menjadi default; `VITE_API_URL` tetap bisa menimpa untuk pengembangan lokal. */
export const API_BASE_URL = (import.meta.env.VITE_API_URL ?? 'https://api.contribo.id').replace(/\/$/, '');

/**
 * Klien HTTP ke contribo-api (lihat docs/05-API-CONTRACT.md §3).
 *
 * - Login memakai cookie sesi Sanctum, jadi `withCredentials` wajib dan
 *   tidak ada token yang disimpan di localStorage/sessionStorage.
 * - `withXSRFToken` mengirim header X-XSRF-TOKEN dari cookie XSRF-TOKEN.
 *   Sebelum POST/PATCH/PUT/DELETE, panggil `ensureCsrfCookie()` dulu.
 */
export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
});

/** Ambil cookie CSRF Sanctum sebelum request yang mengubah data (POST/PATCH/PUT/DELETE). */
export async function ensureCsrfCookie(): Promise<void> {
  await api.get('/sanctum/csrf-cookie');
}

/** Ambil pesan error yang rapi dari format error standar contribo-api (§1.1). */
export function extractApiError(err: unknown, fallback = 'Terjadi kesalahan saat menghubungi server.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; errors?: Record<string, string[]> } | undefined;
    if (data?.errors) {
      const first = Object.values(data.errors).flat()[0];
      if (first) return first;
    }
    if (data?.message) return data.message;
  }
  return fallback;
}
