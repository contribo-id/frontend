/*
 * Dimuat di <head> sebelum halaman digambar (sengaja tidak memakai defer/module).
 *
 * dist/index.html berisi HTML landing hasil prerender, dan hosting SPA menyajikan file
 * yang sama untuk semua URL. Di halaman selain "/", tandai <html> supaya CSS di
 * index.html menyembunyikan HTML landing itu sampai aplikasi selesai dimuat, sehingga
 * tidak sempat terlihat sekilas. File terpisah (bukan inline) agar lolos CSP script-src 'self'.
 */
if (location.pathname !== '/') document.documentElement.classList.add('non-landing-route');
