import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { AuthUser } from '../../auth/types';
import { ChatIcon, ForumIcon, GitHubIcon, SendIcon } from '../../landing/components/Icons';
import { api, ensureCsrfCookie, extractApiError } from '../../../lib/api';
import { Link } from '../../../lib/router';
import type { ProjectRecord } from '../types';

/** Contoh pertanyaan pembuka; diklik untuk mengisi kolom pesan. */
const SUGGESTIONS = [
  'Issue mana yang cocok untuk pemula?',
  'Bagaimana cara menjalankan project ini di lokal?',
  'Boleh mengerjakan issue yang belum berlabel?',
];

/** Batas dari kontrak API `POST projects/{slug}/threads`: title 5–200, body maks. 10000. */
const MIN_LENGTH = 5;
const MAX_TITLE = 200;
const MAX_BODY = 10000;
/** Judul thread diambil dari awal pertanyaan, dipotong supaya enak dibaca di daftar forum. */
const TITLE_PREVIEW = 80;

interface ChatMessage {
  id: number;
  author: string;
  isMaintainer: boolean;
  text: string;
  time: string;
  /** Hanya untuk pesan milik pengguna: status pengiriman ke forum. */
  status?: 'sending' | 'sent' | 'failed';
}

interface Props {
  project: ProjectRecord;
  /** true bila project ada di backend; false untuk project contoh (pengiriman disimulasikan). */
  isLive: boolean;
  user: AuthUser | null;
  /** Pindah ke tab Diskusi untuk melihat thread yang baru dibuat. */
  onOpenForum: () => void;
}

/** Ambil judul thread dari baris pertama pertanyaan. */
function toThreadTitle(text: string): string {
  const firstLine = text.split('\n')[0].trim();
  const limit = Math.min(TITLE_PREVIEW, MAX_TITLE);
  return firstLine.length > limit ? `${firstLine.slice(0, limit - 1).trimEnd()}…` : firstLine;
}

/**
 * Panel "Tanya maintainer" di sidebar halaman detail project.
 *
 * Tampil seperti chat, tetapi bukan chat real-time: PRD menaruh chat internal di luar
 * cakupan (pakai Discord). Setiap pertanyaan dikirim sebagai thread forum project
 * (`POST /api/v1/projects/{slug}/threads`, butuh login + onboarding), jadi jawaban
 * maintainer muncul di tab Diskusi dan bisa dibaca kontributor lain juga.
 */
export default function AskMaintainerPanel({ project, isLive, user, onOpenForum }: Props) {
  const maintainer = project.maintainers[0];
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    isLive
      ? []
      : [
          { id: 1, author: 'nadia', isMaintainer: false, text: 'Kalau belum pernah pakai TypeScript, masih bisa ambil issue di sini?', time: 'Contoh' },
          { id: 2, author: maintainer?.login ?? 'maintainer', isMaintainer: true, text: 'Bisa. Mulai dari issue berlabel good first issue, biasanya tidak banyak menyentuh tipe.', time: 'Contoh' },
        ],
  );
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Gulir ke pesan terbaru setiap ada pesan baru.
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages.length]);

  const setStatus = (id: number, status: ChatMessage['status']) =>
    setMessages((list) => list.map((m) => (m.id === id ? { ...m, status } : m)));

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!user || text.length < MIN_LENGTH) return;

    const id = Date.now();
    setError(null);
    setDraft('');
    setMessages((list) => [...list, { id, author: user.login, isMaintainer: false, text, time: 'Baru saja', status: 'sending' }]);

    if (!isLive) {
      // Project contoh: tidak ada di backend, jadi pengiriman hanya disimulasikan.
      window.setTimeout(() => setStatus(id, 'sent'), 700);
      return;
    }

    try {
      await ensureCsrfCookie();
      await api.post(`/api/v1/projects/${encodeURIComponent(project.slug)}/threads`, {
        title: toThreadTitle(text),
        body: text,
      });
      setStatus(id, 'sent');
    } catch (err) {
      setStatus(id, 'failed');
      setError(extractApiError(err, 'Gagal mengirim pertanyaan.'));
    }
  };

  // Enter mengirim, Shift+Enter membuat baris baru.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  const canSend = draft.trim().length >= MIN_LENGTH;

  return (
    <div className="flex h-[520px] flex-col overflow-hidden rounded-2xl border border-line bg-white">
      {/* Kepala panel */}
      <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
        <div className="flex -space-x-2">
          {(project.maintainers.length ? project.maintainers.slice(0, 3) : [{ login: '?', name: '?' }]).map((m) => (
            <span key={m.login} className="grid h-8 w-8 place-items-center rounded-full bg-ink text-xs font-bold uppercase text-white ring-2 ring-white">
              {(m.name || m.login)[0]}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-ink">Tanya maintainer</p>
          <p className="truncate text-xs text-slate-500">
            {maintainer ? `@${maintainer.login}` : 'Maintainer project'} · {project.office_hours}
          </p>
        </div>
      </div>

      {/* Daftar pesan */}
      <div ref={listRef} className="flex-1 space-y-4 overflow-y-auto px-4 py-4" aria-live="polite">
        <p className="flex items-start gap-2 rounded-xl bg-paper px-3 py-2.5 text-xs leading-relaxed text-slate-600">
          <ForumIcon size={15} className="mt-0.5 shrink-0 text-brand-600" />
          Pertanyaanmu disimpan sebagai thread di forum {project.name}, jadi jawabannya bisa dibaca kontributor lain juga.
        </p>

        {messages.length === 0 && (
          <div className="py-6 text-center">
            <p className="text-sm font-semibold text-ink">Belum ada pertanyaan dari kamu</p>
            <p className="mt-1 text-xs text-slate-500">Nggak ada pertanyaan yang terlalu dasar.</p>
          </div>
        )}

        {messages.map((m) => {
          const mine = user !== null && m.author === user.login && m.status !== undefined;
          return (
            <div key={m.id} className={`enter flex gap-2.5 ${mine ? 'flex-row-reverse' : ''}`}>
              {!mine && (
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold uppercase text-white ${m.isMaintainer ? 'bg-ink' : 'bg-slate-400'}`}>
                  {m.author[0]}
                </span>
              )}
              <div className={`max-w-[85%] ${mine ? 'text-right' : ''}`}>
                <p className={`flex items-center gap-1.5 text-xs text-slate-500 ${mine ? 'justify-end' : ''}`}>
                  <b className="text-slate-700">{mine ? 'Kamu' : `@${m.author}`}</b>
                  {m.isMaintainer && <span className="rounded bg-ink px-1 py-px text-[10px] font-semibold text-white">Maintainer</span>}
                  <span>{m.time}</span>
                </p>
                <p
                  className={`mt-1 inline-block whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-left text-sm leading-relaxed ${
                    mine ? 'rounded-tr-sm bg-brand-600 text-white' : 'rounded-tl-sm bg-slate-100 text-slate-800'
                  }`}
                >
                  {m.text}
                </p>
                {mine && m.status === 'sending' && <p className="mt-1 text-[11px] text-slate-400">Mengirim…</p>}
                {mine && m.status === 'failed' && <p className="mt-1 text-[11px] font-semibold text-red-600">Gagal terkirim</p>}
                {mine && m.status === 'sent' && (
                  <p className="mt-1 text-[11px] text-slate-400">
                    Terkirim ke forum ·{' '}
                    <button type="button" onClick={onOpenForum} className="font-semibold text-brand-600 hover:underline">
                      lihat di Diskusi
                    </button>
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Kolom tulis */}
      <div className="border-t border-line p-3">
        {error && <p className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{error}</p>}

        {user ? (
          <>
            {draft === '' && (
              <div className="mb-2.5 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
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
            <form
              onSubmit={send}
              className="flex items-end gap-2 rounded-xl border border-line bg-white p-1.5 transition focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-100"
            >
              <label htmlFor="ask-maintainer-input" className="sr-only">Tulis pertanyaan untuk maintainer</label>
              <textarea
                id="ask-maintainer-input"
                ref={inputRef}
                rows={1}
                value={draft}
                maxLength={MAX_BODY}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={onKeyDown}
                placeholder={`Tanya soal ${project.name}…`}
                className="max-h-32 min-h-[38px] flex-1 resize-none bg-transparent px-2 py-2 text-sm outline-none [field-sizing:content] placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Kirim pertanyaan"
                title={canSend ? undefined : `Minimal ${MIN_LENGTH} karakter`}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-ink text-white transition hover:bg-brand-600 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
              >
                <SendIcon size={17} />
              </button>
            </form>
          </>
        ) : (
          <Link
            to="/login"
            className="flex items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-600"
          >
            <GitHubIcon size={15} /> Masuk untuk bertanya
          </Link>
        )}

        <a
          href={project.chat_url}
          className="mt-2.5 flex items-center justify-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-brand-700"
        >
          <ChatIcon size={14} /> Butuh ngobrol cepat? Buka {project.chat_channel}
        </a>
      </div>
    </div>
  );
}
