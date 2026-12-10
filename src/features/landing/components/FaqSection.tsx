import Reveal from './Reveal';

/**
 * Aturan main dan tanya jawab di landing page.
 *
 * Tujuan SEO (skill on-page, Illyism/seo-skills): tabel HTML berisi angka nyata dan
 * tanya jawab yang terlihat, supaya mesin pencari dan AI search bisa mengutip jawaban.
 * Semua isi diambil dari docs/01-PRD.md dan docs/05-API-CONTRACT.md. Jangan menambah
 * angka atau klaim yang tidak ada di dokumen; perbarui di sini bila aturannya berubah.
 */
const RULES: { rule: string; value: string }[] = [
  { rule: 'Klaim aktif per orang', value: 'Maksimal 2 issue' },
  { rule: 'Masa berlaku klaim', value: '7 hari, dengan pengingat di hari ke-5' },
  { rule: 'Klaim tanpa pull request', value: 'Dilepas otomatis di hari ke-7' },
  { rule: 'Syarat PR terverifikasi', value: 'Merged dan diberi label contribo:valid oleh maintainer yang bukan penulis PR' },
  { rule: 'Profil portofolio', value: 'Bisa dibuka tanpa login; bisa disembunyikan kapan saja' },
  { rule: 'Cara masuk', value: 'Akun GitHub, tanpa password terpisah' },
];

const QUESTIONS: { q: string; a: string }[] = [
  {
    q: 'Apa itu Contribo?',
    a: 'Contribo adalah komunitas untuk mahasiswa Indonesia yang ingin mengerjakan project open source sungguhan. Semua repo ada di GitHub Org contribo-id. Kamu memilih issue, mengerjakannya lewat pull request, lalu PR yang diterima maintainer tercatat di profil portofoliomu.',
  },
  {
    q: 'Siapa yang bisa ikut?',
    a: 'Mahasiswa yang punya akun GitHub dan paham dasar Git. Kalau belum pernah membuat PR ke repo orang lain, mulai dari issue berlabel good first issue: tugasnya kecil dan jelas.',
  },
  {
    q: 'Berapa biayanya?',
    a: 'Gratis. Contribo tidak punya fitur berbayar, bounty, atau sertifikat berbayar.',
  },
  {
    q: 'Bagaimana PR bisa masuk ke portofolio?',
    a: 'PR harus di-merge, lalu maintainer yang bukan penulis PR memberi label contribo:valid. PR yang asal jadi, misalnya hanya mengganti spasi, tidak dihitung.',
  },
  {
    q: 'Kalau buntu, tanya ke mana?',
    a: 'Setiap project punya forum diskusi, jadi jawabannya bisa dibaca kontributor lain juga. Untuk ngobrol cepat atau office hours dengan maintainer, pakai GitHub Discussions.',
  },
];

export default function FaqSection() {
  return (
    <section id="faq" className="scroll-mt-16 border-t border-line bg-paper">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 md:grid-cols-[1fr_1.15fr] md:py-24">
        <Reveal>
          <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Bagaimana aturan main di Contribo?</h2>
          <p className="mt-4 leading-relaxed text-slate-600">
            Aturannya sengaja sedikit dan sama untuk semua orang, supaya issue tidak ditahan terlalu lama dan portofolio hanya berisi kontribusi yang sudah di-review.
          </p>

          <div className="mt-8 overflow-hidden rounded-2xl border border-line bg-white">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Aturan klaim issue dan verifikasi pull request di Contribo</caption>
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-4 py-3">Aturan</th>
                  <th scope="col" className="px-4 py-3">Ketentuan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {RULES.map(({ rule, value }) => (
                  <tr key={rule}>
                    <th scope="row" className="px-4 py-3 align-top font-semibold text-ink">{rule}</th>
                    <td className="px-4 py-3 text-slate-600">{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Reveal>

        <Reveal delay={0.1}>
          <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Tanya jawab</h2>
          <div className="mt-8 divide-y divide-line border-y border-line">
            {QUESTIONS.map(({ q, a }) => (
              <div key={q} className="py-5">
                <h3 className="font-bold text-ink">{q}</h3>
                <p className="mt-2 leading-relaxed text-slate-600">{a}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
