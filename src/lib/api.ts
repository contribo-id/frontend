import axios from 'axios';

/**
 * Klien HTTP ke contribo-api (lihat docs/05-API-CONTRACT.md §3).
 *
 * - Login memakai cookie sesi Sanctum, jadi `withCredentials` wajib dan
 *   tidak ada token yang disimpan di localStorage/sessionStorage.
 * - `withXSRFToken` mengirim header X-XSRF-TOKEN dari cookie XSRF-TOKEN.
 *   Sebelum POST/PATCH/PUT/DELETE, panggil `GET /sanctum/csrf-cookie` dulu.
 * - Fallback ke backend lokal bila VITE_API_URL belum diatur.
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8000',
  withCredentials: true,
  withXSRFToken: true,
  headers: { Accept: 'application/json' },
});
