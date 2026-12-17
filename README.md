# contribo-web

Frontend [contribo.id](https://contribo.id): React SPA statis (React, TypeScript, Vite, Tailwind).

Rancangan produk dan teknis ada di [docs/](docs/). Aturan untuk AI agent ada di [AGENTS.md](AGENTS.md).

> **Status:** repositori ini baru berisi dokumentasi. Kode aplikasi belum dibuat, jadi belum ada perintah install atau jalankan. Bagian itu ditambahkan setelah proyek Vite dibuat.

## Cara kerja dengan backend

Frontend tidak punya server dan tidak menyimpan data. Semua data datang dari API backend (`contribo-api`, repositori terpisah).

| | Development | Production |
|---|---|---|
| Frontend | `http://localhost:5173` | `https://contribo.id` |
| API | `https://api.contribo.id` | `https://api.contribo.id` |

- Frontend development selalu memakai API production. Build production juga memakai API production, atau `VITE_API_URL` jika dikonfigurasi. Semua variabel `VITE_*` ikut terkirim ke browser, jadi jangan menaruh secret di sana.
- Login memakai cookie sesi Sanctum, bukan token. Request ke API membawa cookie (`withCredentials`). Sebelum mutasi, production mengambil CSRF cookie lewat `/sanctum/csrf-cookie`; frontend localhost mengambil token lewat `/api/v1/csrf-token` dan menyimpannya hanya di memori. Contoh ada di [docs/05](docs/05-API-CONTRACT.md#3-autentikasi).
- Saat frontend berjalan di localhost, login GitHub meminta backend mengembalikan browser ke origin frontend lokal. Backend hanya menerima URL callback yang di-allowlist; production tetap kembali ke `FRONTEND_URL`.
- Untuk sesi lokal lewat API production, backend harus mengizinkan origin localhost dan cookie cross-site. Browser yang memblokir third-party cookies mungkin tetap memerlukan pengaturan privasi atau frontend HTTPS pada subdomain contribo.id.

Untuk menjalankan backend di komputer, ikuti README repositori `contribo-api`.

## Dokumen

| File | Isinya |
|---|---|
| [docs/01-PRD.md](docs/01-PRD.md) | Fitur dan tujuan MVP |
| [docs/02-DATA-AND-ARCHITECTURE.md](docs/02-DATA-AND-ARCHITECTURE.md) | Arsitektur, environment, hosting frontend |
| [docs/03-EVAL-SUITE-AND-GUARDRAILS.md](docs/03-EVAL-SUITE-AND-GUARDRAILS.md) | Pengujian dan pengaman |
| [docs/04-MONITORING-AND-COST-BUDGET.md](docs/04-MONITORING-AND-COST-BUDGET.md) | Pemantauan dan batas biaya |
| [docs/05-API-CONTRACT.md](docs/05-API-CONTRACT.md) | Aturan tiap endpoint: siapa yang boleh, isi request, kode error |
| [docs/openapi.yaml](docs/openapi.yaml) | Versi mesin dari kontrak API |
| [docs/06-TESTING-POSTMAN.md](docs/06-TESTING-POSTMAN.md) | Mencoba API lewat Postman |
| [docs/postman/](docs/postman) | Collection dan environment Postman |

Dokumen di `docs/` adalah **salinan dari repositori backend**. Backend adalah sumber kebenarannya, terutama `05-API-CONTRACT.md` dan `openapi.yaml`. Jangan mengubahnya di sini; bila ada yang salah atau berubah, perbarui di backend lalu salin ulang.
