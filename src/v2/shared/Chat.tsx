import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowUp, Camera, Mic, Square, Trash2, X } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import { toast } from '@/hooks/use-toast';
import { ApiError } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, IconButton } from '../kit/basics';
import { Window } from '../kit/Overlay';
import { Loading } from '../kit/States';
import { VidyaOrb } from '../kit/VidyaOrb';
import { Reply } from './Reply';
import { useChat, type Talk, type Turn } from './useChat';
import './chat.css';

/** Speaks into the box; nothing is sent before the student has read it. Browsers without it show no button. */
function useVoice(onText: (t: string) => void) {
  const w = window as unknown as Record<string, new () => { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; onerror: (e: { error: string }) => void }>;
  const Listener = w.SpeechRecognition ?? w.webkitSpeechRecognition, now = useRef<InstanceType<typeof Listener> | null>(null), [on, setOn] = useState(false);
  useEffect(() => () => now.current?.stop(), []);
  if (!Listener) return null;
  return {
    on,
    toggle: () => {
      if (on) { now.current?.stop(); return; }
      const l = new Listener(); now.current = l; l.lang = 'en-IN'; l.interimResults = false;
      l.onresult = (e) => onText(Array.from(e.results).map((r) => r[0].transcript).join(' ')); l.onend = () => setOn(false);
      l.onerror = (e) => { if (e.error !== 'aborted' && e.error !== 'no-speech') toast({ title: 'The microphone is not free', description: 'Allow it in your browser, or type your question.', variant: 'destructive' }); };
      l.start(); setOn(true);
    },
  };
}

function Said({ turn }: { turn: Turn }) {
  if (turn.role === 'user') return <li className="said said-own"><span className="only-readers">You: </span><p>{turn.content}</p></li>;
  const books = [...new Set((turn.citations ?? []).map((c) => [c.title, c.chapter].filter(Boolean).join(', ')).filter(Boolean))], links = (turn.actions ?? []).filter((a) => a.href.startsWith('/') && !a.href.startsWith('//'));
  return (
    <li className="said">
      <VidyaOrb />
      <div><span className="only-readers">Vidya: </span><Reply text={turn.content} />
        {links.length > 0 && <div className="said-links">{links.map((a) => <Link key={a.href} href={a.href} className={buttonClass('plain', true)}>{a.label}</Link>)}</div>}
        {books.length > 0 && <small className="soft">From: {books.join('; ')}</small>}
      </div>
    </li>
  );
}

function Trouble({ error }: { error: Error }) {
  const { status, code } = error instanceof ApiError ? error : { status: 0, code: '' }, plan = status === 402 || code === 'TRIAL_VIDYA_CHAT_LIMIT';
  return <div className="chat-trouble" role="alert"><p><b>{plan ? 'Your free questions are used up.' : status === 429 ? 'That was the last question for now.' : 'Vidya did not answer.'}</b> {plan ? 'Subscribe to go on asking.' : status && status < 500 ? error.message : 'Your question is in the box again. Please send it once more.'}</p>{plan && <Link href="/auth/subscribe" className={buttonClass('main', true)}>See the plan</Link>}</div>;
}

type Send = (words: string) => void;
/** A talk with Vidya: questions, photos, voice. The same for everybody; a portal says where the talk is kept and what to start with.
    `above` stands over the talk, `start` under the first hello. `spent`: no questions left, so nothing asks. `?prompt=` comes from an "Ask Vidya" button and is sent at once. */
export function Chat({ talk: source, note, hello, start, ideas: starters, check, above, spent = false, onAnswer }: {
  talk: Talk; note: string; hello: string; start?: ReactNode; ideas: string[]; check: string; above?: (send: Send, busy: boolean) => ReactNode; spent?: boolean; onAnswer?: (fine: boolean) => void;
}) {
  const { turns, coming, error, ask, askPhoto, clear, loading, failed, retry } = useChat(source);
  const search = useSearch(), [here, go] = useLocation(), [text, setText] = useState(''), [photo, setPhoto] = useState<File | null>(null), [asking, setAsking] = useState(false);
  const end = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null), pick = useRef<HTMLInputElement>(null), voice = useVoice((t) => setText((old) => `${old} ${t}`.trim()));
  const picture = useRef<string>(); if (!photo && picture.current) { URL.revokeObjectURL(picture.current); picture.current = undefined; } if (photo && !picture.current) picture.current = URL.createObjectURL(photo);

  const send = async (words: string, file: File | null = null) => {
    if (coming !== null || (!words.trim() && !file)) return;
    setText(''); setPhoto(null);
    const fine = file ? await askPhoto(file, words.trim() || 'Explain this picture') : await ask(words.trim());
    onAnswer?.(fine);
    if (!fine) { setText((now) => now || words); setPhoto((now) => now ?? file); }
  };
  const sent = useRef(false), prompt = new URLSearchParams(search).get('prompt');
  useEffect(() => { // once, and not again when the page is loaded again
    if (loading || !prompt || sent.current) return;
    sent.current = true; go(here, { replace: true }); void send(prompt);
  }, [loading, prompt]); // eslint-disable-line react-hooks/exhaustive-deps -- `send` is new on every draw
  // The newest line stays in sight, unless the student reads further up.
  const last = `${turns.length}${coming ?? ''}${error?.message ?? ''}`, near = useRef(true);
  useEffect(() => { let was = window.scrollY; const look = () => { // an answer that grows also moves the end away: only going up means reading
    const now = window.scrollY; if (window.innerHeight + now > document.documentElement.scrollHeight - 200) near.current = true; else if (now < was) near.current = false; was = now; }; window.addEventListener('scroll', look, { passive: true }); return () => window.removeEventListener('scroll', look); }, []);
  useEffect(() => { if (coming === '') near.current = true; if (near.current && (turns.length || error)) end.current?.scrollIntoView({ block: 'end' }); }, [last]); // eslint-disable-line react-hooks/exhaustive-deps -- `last` holds all of them
  useEffect(() => { const b = box.current; if (b) { b.style.height = 'auto'; b.style.height = `${Math.min(b.scrollHeight + 2, 180)}px`; } }, [text]);

  const empty = !turns.length && coming === null;
  const talk = useRef<HTMLOListElement>(null); // formulas and pictures arrive later and push the end down
  useEffect(() => { if (!talk.current) return; const grown = new ResizeObserver(() => { if (near.current) end.current?.scrollIntoView({ block: 'end' }); }); grown.observe(talk.current); return () => grown.disconnect(); }, [empty, loading]);
  const ideas = <ul className="ideas">{starters.map((q) => <li key={q}><button type="button" disabled={coming !== null} onClick={() => { setAsking(false); void send(q); }}>{q}</button></li>)}</ul>;
  return (
    <Sheet note={note} actions={turns.length > 0 && <>
      {!spent && <Window open={asking} onOpenChange={setAsking} title="Questions to start with" trigger={<Button look="plain" small>Ideas</Button>}>{ideas}</Window>}
      <Clear onClear={clear} busy={coming !== null} /></>}>
      {above?.((words) => void send(words), coming !== null)}
      <Card className={`chat ${empty ? 'chat-empty' : ''}`}>
        {loading ? <Loading rows={4} label="Loading your talk" /> : empty ? (
          <div className="chat-start">
            <VidyaOrb /><h2>{hello}</h2>
            {start}
          </div>
        ) : <ol ref={talk} className="talk" aria-label="Your talk with Vidya">{turns.map((t, i) => <Said key={i} turn={t} />)}{coming !== null && <li className="said" aria-busy="true"><VidyaOrb /><div>{coming ? <Reply text={coming} /> : <p className="thinking">Vidya is thinking<i /><i /><i /></p>}</div></li>}</ol>}
        {failed && <p className="chat-trouble">Your earlier questions did not load. <Button look="quiet" small onClick={retry}>Load them again</Button></p>}
        <p className="only-readers" role="status">{coming === '' ? 'Vidya is thinking' : coming === null && turns.at(-1)?.role === 'assistant' ? 'Vidya has answered' : ''}</p>
        {error && <Trouble error={error} />}
        <div ref={end} className="chat-end" />
      </Card>
      {!spent && <form className={`writer ${empty ? 'writer-still' : ''}`} onSubmit={(e) => { e.preventDefault(); void send(text, photo); }}>
        {photo && <div className="writer-photo"><img src={picture.current} alt="Your photo" /><span>Write what you want to know about it, or just send it.</span><IconButton icon={X} label="Remove the photo" onClick={() => setPhoto(null)} /></div>}
        <input ref={pick} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { setPhoto(f); box.current?.focus(); } }} />
        <IconButton icon={Camera} label="Add a photo" onClick={() => pick.current?.click()} />
        {voice && <IconButton icon={voice.on ? Square : Mic} label={voice.on ? 'Stop listening' : 'Speak your question'} aria-pressed={voice.on} onClick={voice.toggle} />}
        <textarea ref={box} rows={1} aria-label="Your question" placeholder={voice?.on ? 'Listening' : 'Ask Vidya'} maxLength={4000} value={text} onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(hover: hover)').matches) { e.preventDefault(); void send(text, photo); } }} />
        <Button type="submit" icon={ArrowUp} busy={coming !== null} disabled={!text.trim() && !photo} aria-label="Send"><span className="writer-word">Send</span></Button>
      </form>}
      {empty && !loading && !spent && ideas}
      <p className="soft chat-note">{check}</p>
    </Sheet>
  );
}

function Clear({ onClear, busy }: { onClear: () => Promise<void>; busy: boolean }) {
  const [open, setOpen] = useState(false), [working, setWorking] = useState(false);
  const go = async () => { setWorking(true); await onClear().then(() => setOpen(false), () => toast({ title: 'The talk was not cleared. Try again.', variant: 'destructive' })); setWorking(false); };
  return <Window open={open} onOpenChange={setOpen} title="Clear this talk?" note="All your questions and Vidya's answers go. This cannot be undone." trigger={<Button look="plain" small icon={Trash2} disabled={busy}>Clear</Button>} footer={<><Button look="plain" onClick={() => setOpen(false)}>Keep it</Button><Button look="danger" busy={working} onClick={go}>Clear it</Button></>}>{null}</Window>;
}
