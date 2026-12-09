import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { DISCORD_URL } from '../../landing/data';
import { ChatIcon, CloseIcon, ForumIcon, SendIcon } from '../../landing/components/Icons';
import type { ProjectDetail, QuestionMessage } from '../data';

/** Contoh pertanyaan pembuka yang bisa diklik untuk mengisi kolom pesan. */
const SUGGESTIONS = [
  'Issue mana yang cocok untuk pemula?',
  'Bagaimana cara menjalankan project ini di lokal?',
  'Boleh mengerjakan issue yang belum berlabel?',
];

/** Batas panjang pesan; sama dengan batas `body` thread di backend bila nanti disambungkan. */
const MAX_LENGTH = 1000;

interface SentMessage extends QuestionMessage {
  /** Pesan yang dikirim dari sesi ini, ditandai status pengirimannya. */
  pending: boolean;
}

interface Props {
  project: ProjectDetail;
  /** Dipanggil saat tombol tutup ditekan (hanya ada di tampilan mobile/sheet). */
  onClose?: () => void;
}

/**
 * Panel tanya-jawab dengan maintainer project.
 *
 * Tampil seperti chat, tetapi bukan chat real-time: PRD menaruh chat internal di luar
 * cakupan (pakai Discord). Pertanyaan disimpan sebagai thread di forum project
 * (POST /api/v1/projects/{slug}/threads), jadi jawabannya juga bisa dibaca kontributor lain.
 * Saat ini pengiriman hanya disimulasikan di state lokal.
 */
export default function AskMaintainerPanel({ project, onClose }: Props) {
  const [messages, setMessages] = useState<SentMessage[]>(() => project.questions.map((q) => ({ ...q, pending: false })));
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const owner = project.maintainers[0];
  const names = project.maintainers.map((m) => m.name.split(' ')[0]).join(' & ');

  // Gulir ke pesan terbaru setiap ada pesan baru.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  // "Mengirim" → "Terkirim ke forum" setelah jeda singkat (simulasi request ke API).
  useEffect(() => {
    if (!messages.some((m) => m.pending)) return;
    const id = window.setTimeout(() => setMessages((list) => list.map((m) => ({ ...m, pending: false }))), 900);
    return () => window.clearTimeout(id);
  }, [messages]);

  const send = (e?: FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setMessages((list) => [...list, { author: 'Kamu', isMaintainer: false, text, time: 'baru saja', pending: true }]);
    setDraft('');
    inputRef.current?.focus();
  };

  // Enter mengirim, Shift+Enter membuat baris baru.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-white">
      {/* Kepala panel */}
      <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
        <div className="flex -space-x-2">
          {project.maintainers.map((m) => (
            <span key={m.login} className={`grid h-9 w-9 place-items-center rounded-full text-sm font-bold text-white ring-2 ring-white ${m.color}`}>{m.name[0]}</span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-ink">Tanya maintainer</p>
          <p className="truncate text-xs text-slate-500">{names} · office hours {project.officeHours.toLowerCase()}</p>
        </div>
        {onClose && (
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-ink" aria-label="Tutup panel tanya maintainer">
            <CloseIcon size={20} />
          </button>
        )}
      </div>

      {/* Daftar pesan */}
      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
        <p className="flex items-start gap-2 rounded-xl bg-paper px-3 py-2.5 text-xs leading-relaxed text-slate-600">
          <ForumIcon size={15} className="mt-0.5 shrink-0 text-brand-600" />
          Pertanyaanmu disimpan sebagai thread di forum {project.name}, jadi jawabannya bisa dibaca kontributor lain juga.
        </p>

        {messages.length === 0 && (
          <div className="py-6 text-center">
            <span className={`mx-auto grid h-12 w-12 place-items-center rounded-full text-lg font-bold text-white ${owner.color}`}>{owner.name[0]}</span>
            <p className="mt-3 text-sm font-semibold text-ink">Belum ada pertanyaan</p>
            <p className="mt-1 text-xs text-slate-500">Jadi yang pertama. Nggak ada pertanyaan yang terlalu dasar.</p>
          </div>
        )}

        {messages.map((m, i) => {
          const mine = m.author === 'Kamu';
          return (
            <div key={i} className={`enter flex gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}>
              {!mine && (
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold text-white ${m.isMaintainer ? 'bg-ink' : 'bg-slate-400'}`}>{m.author[0]}</span>
              )}
              <div className={`max-w-[85%] ${mine ? 'text-right' : ''}`}>
                <p className={`flex items-center gap-1.5 text-xs text-slate-500 ${mine ? 'justify-end' : ''}`}>
                  <b className="text-slate-700">{m.author}</b>
                  {m.isMaintainer && <span className="rounded bg-ink px-1 py-px text-[10px] font-semibold text-white">Maintainer</span>}
                  <span>{m.time}</span>
                </p>
                <p className={`mt-1 inline-block whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-left text-sm leading-relaxed ${mine ? 'rounded-tr-sm bg-brand-600 text-white' : 'rounded-tl-sm bg-slate-100 text-slate-800'}`}>
                  {m.text}
                </p>
                {mine && (
                  <p className="mt-1 text-[11px] text-slate-400">{m.pending ? 'Mengirim…' : 'Terkirim ke forum · menunggu balasan'}</p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Saran pertanyaan + kolom tulis */}
      <div className="border-t border-line p-3">
        {draft === '' && (
          <div className="mb-2.5 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                onClick={() => {
                  setDraft(s);
                  inputRef.current?.focus();
                }}
                className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-brand-400 hover:text-brand-700"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        <form onSubmit={send} className="flex items-end gap-2 rounded-xl border border-line bg-white p-1.5 transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100">
          <label htmlFor="ask-input" className="sr-only">Tulis pertanyaan untuk maintainer</label>
          <textarea
            id="ask-input"
            ref={inputRef}
            rows={1}
            value={draft}
            maxLength={MAX_LENGTH}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={`Tanya soal ${project.name}…`}
            className="max-h-32 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none [field-sizing:content] placeholder:text-slate-400"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="Kirim pertanyaan"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            <SendIcon size={17} />
          </button>
        </form>
        <a href={DISCORD_URL} className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-700">
          <ChatIcon size={14} /> Butuh ngobrol cepat? Buka {project.chat.channel} di Discord
        </a>
      </div>
    </div>
  );
}
