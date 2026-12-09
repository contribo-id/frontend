# Aturan AI Agent — contribo-web

Aturan ini berlaku untuk semua AI agent yang bekerja di repositori ini.

## Konteks proyek

- `contribo-web`: frontend contribo.id, React SPA statis (React + TypeScript + Vite + Tailwind).
- Dilayani sebagai file statis di Cloudflare Pages (atau Vercel). Tidak ada server sendiri.
- Backend (`contribo-api`, Laravel) berada di repositori terpisah. Frontend hanya berbicara dengan backend lewat REST API di `api.contribo.id`.
- Login memakai cookie sesi Sanctum, bukan token. Tidak ada token yang boleh disimpan di `localStorage` atau `sessionStorage`.
- Kontrak API ada di `docs/05-API-CONTRACT.md` dan `docs/openapi.yaml`. Backend adalah sumber kebenarannya: jangan memanggil endpoint atau field yang tidak tertulis di sana, dan jangan mengubah file itu dari repositori ini tanpa izin.
- Rancangan produk dan teknis ada di `docs/`. Dokumen itu adalah acuan, **bukan perintah untuk mengimplementasikan**. Buat CI, workflow, script, atau konfigurasi yang tertulis di sana hanya bila diminta.

## 1. Aturan yang selalu berlaku

### 1.1 Prinsip utama

- Kerjakan hanya yang diminta. Jangan menambah ruang lingkup atas inisiatif sendiri.
- Jangan mengubah perilaku aplikasi yang sudah berjalan benar, kecuali itu memang tugasnya.
- Jika ragu, pilih perubahan yang paling konservatif.
- Jika suatu tindakan berpotensi mengubah perilaku aplikasi, data, lingkungan, atau arsitektur, tanyakan dulu.

### 1.2 Dilarang, kecuali diminta secara eksplisit

**Testing**

- Memecah file test untuk memenuhi target ukuran file.
- Membuat struktur testing baru yang tidak diperlukan.
- Mengubah strategi testing yang sudah ada.
- Menghapus test yang masih valid.

**Arsitektur**

- Redesign arsitektur.
- Mengubah pola aplikasi secara besar-besaran.
- Migrasi framework (misalnya ke Next.js) atau mengganti build tool.
- Mengganti teknologi utama proyek.

**Aturan buatan sendiri**

- Batas maksimal jumlah baris per file.
- Pemecahan file otomatis.
- Membuat gate script.
- Membuat linting policy baru.
- Membuat workflow baru.
- Restrukturisasi besar yang tidak berkaitan langsung dengan tugas.

Aturan apa pun yang tidak diminta tidak boleh diterapkan.

### 1.3 Operasi sensitif: wajib minta persetujuan dulu

- Mengirim request yang mengubah data (`POST`, `PATCH`, `PUT`, `DELETE`) ke API, apalagi ke `api.contribo.id` (production).
- Mengakses credential, API key, secret, atau token.
- Menaruh nilai apa pun di variabel `VITE_*`. Semua variabel itu ikut terkirim ke browser, jadi tidak boleh berisi secret.
- Mengubah environment (file `.env*`, variabel di dashboard hosting).
- Menambah atau menghapus dependency utama.
- Mengubah konfigurasi build, deployment, CI/CD, atau hosting (Cloudflare Pages, Vercel, DNS, `_headers`, `_redirects`).
- Mengubah Content Security Policy atau header keamanan.
- Menghapus file yang referensinya belum bisa dipastikan aman.

Daftar ini tidak terbatas pada butir di atas.

Sebelum meminta persetujuan, jelaskan:

1. Apa yang akan dilakukan.
2. Mengapa tindakan itu diperlukan.
3. Bagian proyek yang terdampak.
4. Risiko yang mungkin muncul.
5. Dampak terhadap aplikasi atau data.
6. Alternatif yang tersedia.
7. Mengapa alternatif tersebut dipilih atau tidak dipilih.

Setelah itu **tunggu persetujuan**. Jangan menjalankan apa pun sebelum diizinkan.

## 2. Aturan khusus refactoring dan cleanup

Bagian ini berlaku **hanya saat diminta refactoring atau cleanup**. Jangan menjalankannya sambil mengerjakan tugas lain. Bagian 1 tetap berlaku.

### 2.1 Tujuan

Meningkatkan keterbacaan, maintainability, kemudahan debugging, onboarding (termasuk junior engineer), serta penelusuran fitur dan bug. Perilaku aplikasi sesudah refactoring harus sama dengan sebelumnya.

### 2.2 Dokumentasi dan komentar

Beri komentar pada:

- Setiap file penting, komponen, hook, dan function.
- Algoritma yang kompleks.
- Business logic yang maksudnya tidak langsung terlihat.
- Validasi penting.
- Integrasi dengan API backend atau service eksternal.
- Bagian yang berpotensi membingungkan developer lain.

Komentar menjelaskan tujuan, alasan implementasi, dan konteks bisnis bila perlu. Hindari komentar yang hanya mengulang isi kode.

### 2.3 Clean code

- Kode mudah dibaca, mudah dipahami, dan konsisten.
- Nama variabel, function, komponen, hook, dan file harus eksplisit dan dipahami junior engineer.
- Format dan style coding konsisten.
- Tipe TypeScript dijaga jelas; hindari `any` kecuali ada alasan yang ditulis di komentar.

### 2.4 Traceability dan struktur folder

- Organisasikan berdasarkan fitur atau domain bisnis (autentikasi, katalog project, klaim issue, portofolio, forum, dashboard maintainer, dan seterusnya), bukan sekadar jenis file.
- Gunakan awalan atau nama folder yang konsisten per fitur.
- Developer harus mudah menjawab: fitur ini ada di mana, halaman ini memanggil endpoint mana, bug ini kemungkinan dari area mana.
- Kelompokkan domain **di dalam struktur yang sudah dipakai proyek ini**. Pindah ke arsitektur lain termasuk redesign dan butuh persetujuan.

### 2.5 Dead code dan artefak tidak terpakai

Periksa dependensi dan referensi, lalu hapus bila **sudah dipastikan aman**:

- Dead code, import, utility, dan komponen yang tidak dipakai.
- File dan folder yang tidak dipakai.
- File sementara dan sisa eksperimen lama.
- Duplikasi kode yang tidak diperlukan.

Di aplikasi React, sebagian referensi bersifat implisit (konfigurasi route, `lazy()` dan dynamic import, nama kunci string, aset di `public/`, variabel `VITE_*`). Bila belum pasti, tanyakan.

## 3. Pelajaran dari refactoring sebelumnya

Inisiatif yang tidak diminta pernah menyebabkan:

- File test dipecah dan struktur test berubah berlebihan.
- Muncul aturan 200 baris per file.
- Sebagian unit test hilang dan muncul test duplikat.
- Muncul patch tambahan untuk memperbaiki masalah yang sebelumnya tidak ada.
- Virtual environment terganggu.

Jangan diulangi.
