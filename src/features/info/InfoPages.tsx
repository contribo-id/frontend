import type { ReactNode } from 'react';
import { ChatIcon, GitHubIcon } from '../landing/components/Icons';
import { COMMUNITY_URL, GITHUB_ORG_URL } from '../landing/data';
import { Link } from '../../lib/router';

interface Section {
  title: string;
  body: ReactNode;
}

function InfoLayout({
  eyebrow,
  title,
  intro,
  sections,
  aside,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  sections: Section[];
  aside?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 md:py-16">
      <div className="max-w-3xl">
        <p className="font-mono text-xs uppercase tracking-[0.14em] text-brand-600">{eyebrow}</p>
        <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">{title}</h1>
        <p className="mt-3 text-[16px] leading-relaxed text-slate-600">{intro}</p>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_280px]">
        <div className="space-y-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-lg font-bold text-ink">{section.title}</h2>
              <div className="mt-2 space-y-3 text-[15px] leading-relaxed text-slate-700">{section.body}</div>
            </section>
          ))}
        </div>
        {aside && <aside className="space-y-4 self-start rounded-2xl border border-line bg-paper p-5 text-sm">{aside}</aside>}
      </div>
    </div>
  );
}

function ChannelLinks() {
  return (
    <div className="space-y-3">
      <a href={COMMUNITY_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-semibold text-brand-700 hover:underline">
        <ChatIcon size={16} /> Forum komunitas
      </a>
      <a href={GITHUB_ORG_URL} target="_blank" rel="noreferrer" className="flex items-center gap-2 font-semibold text-brand-700 hover:underline">
        <GitHubIcon size={16} /> GitHub Contribo
      </a>
      <a href="mailto:developer@contribo.id" className="block font-semibold text-brand-700 hover:underline">
        developer@contribo.id
      </a>
    </div>
  );
}

export function AboutPage() {
  return (
    <InfoLayout
      eyebrow="Tentang"
      title="Open source sebagai cara belajar, bukan sekadar portofolio."
      intro="Contribo menghubungkan mahasiswa Indonesia dengan project open source nyata, issue yang jelas, dan maintainer yang memberi review. Tujuannya sederhana: kontribusi pertama harus terasa mungkin."
      sections={[
        {
          title: 'Masalah yang kami lihat',
          body: (
            <p>
              Banyak mahasiswa ingin berkontribusi tetapi berhenti di langkah pertama: tidak tahu repo mana yang cocok,
              tidak yakin cara mengklaim issue, atau ragu karena takut salah. Di sisi lain, maintainer kesulitan menemukan
              kontributor yang benar-benar menyelesaikan masalah.
            </p>
          ),
        },
        {
          title: 'Cara kerja singkat',
          body: (
            <ol className="list-decimal space-y-2 pl-5">
              <li>Admin mendaftarkan project organisasi dan menyinkronkan issue dari GitHub.</li>
              <li>Kamu memilih issue, mengklaimnya (maksimal dua klaim aktif selama tujuh hari), lalu membuka pull request.</li>
              <li>Maintainer me-review. Setelah merge, maintainer memberi label <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">contribo:valid</code> bila kontribusinya bermakna.</li>
              <li>Kontribusi terverifikasi muncul di portofolio publikmu, lengkap dengan bukti pull request-nya.</li>
            </ol>
          ),
        },
        {
          title: 'Yang tidak kami lakukan',
          body: (
            <p>
              Kami tidak menghitung commit kosong, perbaikan spasi, atau PR yang tidak terkait issue. Verifikasi dilakukan
              maintainer yang bukan penulis PR agar portofolio tetap bisa dipercaya.
            </p>
          ),
        },
        {
          title: 'Dikelola oleh siapa',
          body: (
            <p>
              Contribo dijalankan oleh komunitas dan relawan yang merawat project di organisasi GitHub{' '}
              <a href={GITHUB_ORG_URL} target="_blank" rel="noreferrer" className="font-semibold text-brand-700 hover:underline">
                contribo-id
              </a>
              . Keputusan produk dan moderasi dipegang admin; keputusan teknis project dipegang maintainer masing-masing.
            </p>
          ),
        },
      ]}
      aside={
        <>
          <h2 className="font-bold text-ink">Terhubung</h2>
          <ChannelLinks />
          <p className="border-t border-line pt-4 text-xs leading-relaxed text-slate-600">
            Ingin mengusulkan project? Ajukan lewat dashboard maintainer setelah akunmu terhubung GitHub.
          </p>
          <Link to="/projects" className="inline-block font-semibold text-brand-700 hover:underline">
            Jelajahi project →
          </Link>
        </>
      }
    />
  );
}

export function ContactPage() {
  return (
    <InfoLayout
      eyebrow="Kontak"
      title="Ada pertanyaan, laporan, atau ide kerja sama?"
      intro="Pilih kanal yang paling sesuai supaya pesanmu sampai ke orang yang tepat. Untuk pertanyaan teknis tentang project, tulis langsung di forum project agar jawabannya bisa dibaca kontributor lain."
      sections={[
        {
          title: 'Pertanyaan umum dan komunitas',
          body: (
            <p>
              Gunakan forum komunitas untuk bertanya soal alur kontribusi, klaim issue, atau cara memulai. Pertanyaan yang
              bersifat publik lebih baik dijawab di tempat publik.
            </p>
          ),
        },
        {
          title: 'Bug di platform Contribo',
          body: (
            <p>
              Laporkan lewat issue di repositori frontend/backend organisasi Contribo. Sertakan langkah reproduksi, halaman
              yang terdampak, dan tangkapan layar bila ada. Jangan menulis data pribadi di issue publik.
            </p>
          ),
        },
        {
          title: 'Privasi, keamanan, dan penghapusan akun',
          body: (
            <p>
              Permintaan terkait data pribadi atau laporan kerentanan dapat dikirim ke{' '}
              <a href="mailto:developer@contribo.id" className="font-semibold text-brand-700 hover:underline">
                developer@contribo.id
              </a>
              . Untuk kerentanan keamanan, jangan buka issue publik; jelaskan dampak dan langkah reproduksi secara privat.
            </p>
          ),
        },
        {
          title: 'Waktu respons',
          body: (
            <p>
              Kami adalah tim relawan, jadi balasan bisa memakan beberapa hari. Laporan keamanan dan permintaan penghapusan
              data diprioritaskan.
            </p>
          ),
        },
      ]}
      aside={
        <>
          <h2 className="font-bold text-ink">Kanal resmi</h2>
          <ChannelLinks />
          <p className="border-t border-line pt-4 text-xs leading-relaxed text-slate-600">
            Kami tidak pernah meminta password, token GitHub, atau kode OTP lewat kanal mana pun.
          </p>
        </>
      }
    />
  );
}

export function PrivacyPage() {
  return (
    <InfoLayout
      eyebrow="Legal"
      title="Kebijakan Privasi"
      intro="Contribo mengumpulkan data seminimal mungkin untuk menjalankan autentikasi, verifikasi kontribusi, dan portofolio publik. Ringkasan ini menjelaskan data apa yang diproses dan hakmu."
      sections={[
        {
          title: 'Data yang kami kumpulkan',
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Profil GitHub: ID, username, nama tampilan, avatar, dan alamat email dari cakupan OAuth yang disetujui.</li>
              <li>Aktivitas kontribusi: klaim issue, pull request, status verifikasi, lencana, dan progres modul belajar.</li>
              <li>Konten yang kamu tulis: thread forum, balasan, usulan project, dan testimoni.</li>
              <li>Data opsional: tautan CV dan bidang minat yang kamu isi sendiri.</li>
              <li>Data teknis terbatas: log permintaan dan alamat IP untuk keamanan serta pencegahan penyalahgunaan.</li>
            </ul>
          ),
        },
        {
          title: 'Untuk apa data dipakai',
          body: (
            <p>
              Autentikasi dan pengelolaan akun, menampilkan portofolio kontribusi, mengirim notifikasi terkait klaim dan
              review, moderasi komunitas, serta menjaga keamanan layanan. Kami tidak menjual data pribadi dan tidak memakai
              data untuk iklan perilaku.
            </p>
          ),
        },
        {
          title: 'Visibilitas dan cookie',
          body: (
            <p>
              Portofolio publik hanya menampilkan data yang diizinkan pengaturan akun. Kami memakai cookie sesi Sanctum
              yang diperlukan untuk login; tidak ada token akses GitHub yang disimpan di browser. Kamu dapat menyembunyikan
              profil atau CV kapan saja lewat halaman Pengaturan.
            </p>
          ),
        },
        {
          title: 'Penyimpanan dan pihak ketiga',
          body: (
            <p>
              Data disimpan di infrastruktur yang dikelola untuk Contribo dan diproses oleh penyedia hosting serta GitHub
              sebagai penyedia autentikasi. Log teknis disimpan terbatas untuk keamanan. Data tidak ditransfer ke pihak lain
              untuk tujuan komersial.
            </p>
          ),
        },
        {
          title: 'Hakmu',
          body: (
            <p>
              Kamu dapat memperbarui data profil, mengekspor data, menyembunyikan profil, atau menghapus akun melalui{' '}
              <Link to="/dashboard/user/settings" className="font-semibold text-brand-700 hover:underline">Pengaturan</Link>. Penghapusan
              akun menghapus data profil dan menampilkan kontribusi sebagai milik akun yang dihapus sesuai kebutuhan
              integritas riwayat komunitas. Untuk pertanyaan lain, hubungi developer@contribo.id.
            </p>
          ),
        },
        {
          title: 'Anak di bawah umur',
          body: (
            <p>
              Contribo ditujukan untuk pelajar dan pengguna berusia minimal 13 tahun. Jika kamu lebih muda, gunakan akun
              dengan izin orang tua atau wali.
            </p>
          ),
        },
      ]}
      aside={
        <>
          <h2 className="font-bold text-ink">Pertanyaan privasi</h2>
          <p className="text-slate-600">Kirim permintaan akses atau penghapusan data ke:</p>
          <a href="mailto:developer@contribo.id" className="font-semibold text-brand-700 hover:underline">
            developer@contribo.id
          </a>
          <Link to="/terms" className="block border-t border-line pt-4 font-semibold text-brand-700 hover:underline">
            Baca Syarat & Ketentuan →
          </Link>
        </>
      }
    />
  );
}

export function TermsPage() {
  return (
    <InfoLayout
      eyebrow="Legal"
      title="Syarat & Ketentuan"
      intro="Dengan membuat akun atau memakai Contribo, kamu setuju pada aturan berikut. Aturan ini dibuat agar komunitas tetap aman, kolaboratif, dan adil bagi semua kontributor."
      sections={[
        {
          title: 'Akun dan kelayakan',
          body: (
            <p>
              Akun terhubung melalui GitHub. Kamu bertanggung jawab menjaga akses akun GitHub-mu. Satu orang sebaiknya
              memakai satu akun; membuat akun ganda untuk melewati batas klaim atau moderasi dapat menyebabkan pembatasan.
            </p>
          ),
        },
        {
          title: 'Penggunaan yang dapat diterima',
          body: (
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Berkontribusi dengan itikad baik dan mengikuti panduan project serta kode etik komunitas.</li>
              <li>Tidak mengirim spam, konten pelecehan, plagiarisme, atau materi yang melanggar hak orang lain.</li>
              <li>Tidak mencoba mengakses akun, data, atau sistem tanpa izin, termasuk menguji kerentanan di production tanpa koordinasi.</li>
              <li>Tidak memakai otomasi untuk memalsukan kontribusi atau melewati verifikasi maintainer.</li>
            </ul>
          ),
        },
        {
          title: 'Kontribusi dan kepemilikan',
          body: (
            <p>
              Kamu tetap memegang hak atas karyamu. Dengan mengirim kontribusi ke project, kamu setuju kontribusi tersebut
              mengikuti lisensi project yang bersangkutan. Untuk konten forum dan profil, kamu memberi Contribo izin
              menampilkan dan menyimpan konten itu sebagai bagian dari layanan.
            </p>
          ),
        },
        {
          title: 'Verifikasi dan portofolio',
          body: (
            <p>
              Hanya pull request yang di-merge dan diberi label <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">contribo:valid</code>{' '}
              oleh maintainer yang dihitung sebagai kontribusi terverifikasi. Keputusan maintainer dapat ditinjau admin,
              tetapi tidak dijamin selalu sesuai harapanmu.
            </p>
          ),
        },
        {
          title: 'Moderasi dan penghentian',
          body: (
            <p>
              Kami dapat menyembunyikan konten, membatasi fitur, atau menangguhkan akun yang melanggar aturan. Tindakan
              diambil berdasarkan laporan dan bukti yang tersedia. Kamu dapat mengajukan keberatan melalui kanal kontak.
            </p>
          ),
        },
        {
          title: 'Batasan tanggung jawab',
          body: (
            <p>
              Layanan disediakan apa adanya. Kami berusaha menjaga ketersediaan dan keakuratan data, tetapi tidak menjamin
              layanan bebas gangguan. Contribo bukan pihak dalam perjanjian kerja atau kontrak antara kamu dan project
              mana pun.
            </p>
          ),
        },
        {
          title: 'Perubahan aturan',
          body: (
            <p>
              Aturan dapat diperbarui seiring perkembangan layanan. Perubahan penting akan diumumkan melalui kanal komunitas
              atau notifikasi akun. Penggunaan layanan setelah pembaruan berarti kamu menyetujui versi terbaru.
            </p>
          ),
        },
      ]}
      aside={
        <>
          <h2 className="font-bold text-ink">Ringkasan singkat</h2>
          <p className="text-slate-600">Berkontribusi dengan jujur, hormati orang lain, dan jangan memalsukan kontribusi.</p>
          <Link to="/privacy" className="block border-t border-line pt-4 font-semibold text-brand-700 hover:underline">
            Baca Kebijakan Privasi →
          </Link>
          <Link to="/contact" className="block font-semibold text-brand-700 hover:underline">
            Hubungi kami →
          </Link>
        </>
      }
    />
  );
}
