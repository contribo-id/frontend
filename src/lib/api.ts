import axios from 'axios';

/** Development dipatok ke API production; hanya build production yang memakai VITE_API_URL. */
const DEFAULT_API_URL = 'https://api.contribo.id';
const configuredApiUrl = import.meta.env.DEV
  ? DEFAULT_API_URL
  : (import.meta.env.VITE_API_URL ?? DEFAULT_API_URL);
export const API_BASE_URL = configuredApiUrl.replace(/\/$/, '');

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

let localCsrfToken: string | null = null;

api.interceptors.request.use((config) => {
  const method = config.method?.toLowerCase();
  if (
    import.meta.env.DEV
    && localCsrfToken
    && method
    && ['post', 'put', 'patch', 'delete'].includes(method)
  ) {
    config.headers.set('X-CSRF-TOKEN', localCsrfToken);
  }

  return config;
});

/** Ambil token CSRF tanpa menyimpannya secara permanen sebelum mutasi. */
export async function ensureCsrfCookie(): Promise<void> {
  if (import.meta.env.DEV) {
    const { data } = await api.get<{ token: string }>('/api/v1/csrf-token');
    localCsrfToken = data.token;
    return;
  }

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

/** Bentuk respons berhalaman Laravel (resource collection atau paginator manual). */
interface PagedBody<T, M> {
  data?: T[];
  meta?: (M & { last_page?: number; total?: number }) | undefined;
  last_page?: number;
}

/**
 * Muat SEMUA halaman sebuah endpoint daftar (backend membatasi 20-50 data per halaman).
 * Tanpa ini, data setelah halaman pertama tidak pernah tampil di layar.
 * `maxPages` adalah pengaman agar tidak memuat tanpa batas.
 * Mengembalikan baris gabungan dan `meta` dari halaman pertama (mis. jumlah notifikasi belum dibaca).
 */
export async function fetchAllPages<T, M = Record<string, never>>(
  path: string,
  params: Record<string, unknown> = {},
  maxPages = 25,
): Promise<{ rows: T[]; meta: PagedBody<T, M>['meta'] }> {
  const rows: T[] = [];
  let firstMeta: PagedBody<T, M>['meta'];
  let lastPage = 1;

  for (let page = 1; page <= lastPage && page <= maxPages; page += 1) {
    const res = await api.get<PagedBody<T, M>>(path, { params: { ...params, page } });
    const batch = res.data.data ?? [];
    rows.push(...batch);

    if (page === 1) {
      firstMeta = res.data.meta;
      // Beberapa endpoint hanya mengirim `total`; hitung jumlah halaman dari ukuran halaman pertama.
      lastPage = res.data.meta?.last_page
        ?? res.data.last_page
        ?? (res.data.meta?.total && batch.length > 0 ? Math.ceil(res.data.meta.total / batch.length) : 1);
    }
    if (batch.length === 0) break;
  }

  return { rows, meta: firstMeta };
}
