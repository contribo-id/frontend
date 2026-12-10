import { ChannelsIllustration, HeatmapIllustration, ReviewIllustration } from './illustrations/ValueIllustrations';
import Reveal from './Reveal';

const VALUES = [
  {
    illustration: HeatmapIllustration,
    title: 'Riwayat GitHub yang bisa dicek',
    text: 'Setiap PR punya tautan, diff, dan diskusi review-nya. Yang diberi label contribo:valid oleh maintainer masuk ke profil portofoliomu. PR asal jadi, seperti ganti spasi, tidak dihitung.',
  },
  {
    illustration: ReviewIllustration,
    title: 'Feedback dari orang yang baca kodemu',
    text: 'Maintainer dan anggota lain me-review sebelum merge. Kamu belajar menulis kode yang bisa dipahami orang lain, bukan sekadar lolos tugas.',
  },
  {
    illustration: ChannelsIllustration,
    title: 'Teman diskusi yang tetap ada',
    text: 'Pertanyaan per project ditulis di forum supaya jawabannya tidak hilang. Untuk ngobrol cepat, cari tim, atau office hours, ada GitHub Discussions.',
  },
];

/** Tiga alasan praktis bergabung, masing-masing dengan ilustrasi kecil beranimasi. */
export default function ValueBlock() {
  return (
    <section id="community" className="scroll-mt-16 border-t border-line">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-24">
        <Reveal className="max-w-2xl">
          <h2 className="text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">Yang kamu bawa pulang setelah ikut.</h2>
        </Reveal>
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {VALUES.map(({ illustration: Illustration, title, text }, i) => (
            <Reveal key={title} as="article" delay={i * 0.12} className="rounded-2xl border border-line bg-white p-6 transition-colors hover:border-slate-400">
              <div className="rounded-xl bg-paper p-4">
                <Illustration />
              </div>
              <h3 className="mt-6 text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 leading-relaxed text-slate-600">{text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
