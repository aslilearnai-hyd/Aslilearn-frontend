import { useEffect, useRef, useState } from 'react';
import { PenLine, RotateCcw } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useSearch } from 'wouter';
import { isLanguageExcludedTool, isStoryLanguageTool, isStoryPassageLanguageSubject } from '@/lib/ai-tool-subject-rules';
import { apiFetch } from '@/lib/api-config';
import { computeGeminiCostFromTokenUsage } from '@/lib/gemini-token-cost';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, Head, Meter, Row } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { Segment, TextField } from '../kit/Field';
import { Select } from '../kit/Select';
import { Sure } from '../kit/Sure';
import { classWords, plural } from '../lib/text';
import { Facts } from '../shared/Facts';
import { stateOf } from './book-rules';
import { useBooks, useBookWords } from './Books';
import { choicesAt, choose, NOWHERE } from './topic-rules';
import { TopicPicks, useTopics } from './TopicPicks';
import { TEXTS } from './Texts';
import { STUDENT_TOOLS, TEACHER_TOOLS, toolName } from '../shared/tool-names';
import { COUNTS, HAS_KIND, HAS_LEVEL, HAS_TIME, howMany, JOINS, NOTHING, plus, targets, why, writeCalls, writeMistakes, type Made, type Sum, type WriteForm } from './write-rules';
import '../shared/office.css';

const HERE = '/super-admin/ai-generator', BOOK_JOBS = '/api/book-generator', rupees = (n: number) => `₹${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const TOOL_CHOICES = [...STUDENT_TOOLS.map((t) => ({ value: t.id, label: t.name, note: t.text, group: 'For students' })), ...TEACHER_TOOLS.map((t) => ({ value: t.id, label: t.name, note: t.text, group: 'For teachers' }))];
const KINDS = [['All Types', 'All kinds'], ['Single Option', 'One right answer'], ['Multiple Option', 'Several right answers'], ['Integer Type', 'A number as answer']].map(([value, label]) => ({ value, label }));
const QUALITY = { premium: { title: 'Best', note: 'Every text is checked strictly and written again when something is wrong.' }, balanced: { title: 'Good', note: 'Fewer second tries, a little cheaper.' }, fast: { title: 'Quick', note: 'Hardly any second tries, the cheapest.' }, 'premium-batch': { title: 'Best, at half the price', note: 'It comes later, mostly within minutes, at most after a day. If this is not switched on at the server, the texts come at once for the full price.' } };
/** Only for these subjects the server can ask at half the price. */
const HALF_PRICE = /math|science|physics|chemistry|biology/i;
type Answer = { success?: boolean; message?: string; locked?: boolean; data?: Made & { locked?: boolean; jobId?: string; tokenUsage?: { totals?: object; calls?: [] } } };
type Job = { done: boolean; status?: string; locked?: boolean; progress?: string; result?: Answer['data'] | null; error?: string | null };
/** The server sends the cost with some answers and only the used words with others. */
const withCost = (r: NonNullable<Answer['data']>): Made => (typeof r.cost?.inr === 'number' || !r.tokenUsage?.totals ? r : { ...r, cost: { inr: computeGeminiCostFromTokenUsage(r.tokenUsage as Parameters<typeof computeGeminiCostFromTokenUsage>[0]).inr } });

type Calls = ReturnType<typeof writeCalls>;
/** `locked`: what was not started because the same is being written already. */
type State = { at: 'form' } | { at: 'busy'; line: string; sum: Sum; wanted: number } | { at: 'end'; sum: Sum; error?: string; locked?: Calls };

/** The server does not call a stopped job done. */
const isOver = (j?: Job) => Boolean(j?.done || j?.status === 'cancelled');
/** Texts from a book are made by a job on the server; the address keeps it, so the page can be left and opened again. */
function useBookJob(id: string | null) { return useData<Job>(`${BOOK_JOBS}/jobs/${id}`, { enabled: Boolean(id), refetchInterval: (q) => (isOver(q.state.data?.data) ? false : 3000), retry: 6 }); }
/** The running job and what is to be sent after it. It outlives the page: the second order must not be lost when somebody looks at another one. */
type Kept = { job: string; book: string; now: Calls; calls: Calls; sum: Sum };
const KEPT = 'v2-write-job', kept = (): Kept | null => JSON.parse(sessionStorage.getItem(KEPT) ?? 'null'), keep = (k: Kept) => sessionStorage.setItem(KEPT, JSON.stringify(k));

function Running() {
  const { data } = useData<{ jobId: string; progress: string; toolSlug: string; className: string; subjectName: string; topicName: string; records: number }[]>(`${BOOK_JOBS}/batch-jobs`, { refetchInterval: (q) => (q.state.data?.data.length ? 30000 : false) });
  return data?.length ? <Card><Head title="Coming later, at half the price" note="You can leave this page. The texts appear under Texts by themselves." /><div className="rows">{data.map((j) => <Row key={j.jobId} title={`${toolName(j.toolSlug)}: ${j.topicName}`} note={[classWords(j.className), j.subjectName, plural(j.records, 'text'), j.progress].filter(Boolean).join(', ')} />)}</div></Card> : null;
}

type Numbers = { totalGenerations: number; recentSampleSize?: number; estimatedCostInr?: number; };
function SoFar() {
  const { data } = useData<Numbers>('/api/ai-generator/audit/analytics');
  return data ? <Card><Head title="Written so far" /><Facts items={[['Texts in all', data.totalGenerations.toLocaleString('en-IN')], [`Cost of the last ${(data.recentSampleSize ?? 500).toLocaleString('en-IN')}`, data.estimatedCostInr == null ? null : `about ${rupees(data.estimatedCostInr)}`]]} /></Card> : null;
}

export default function Write() {
  const q = new URLSearchParams(useSearch()), jobId = q.get('job'), [, go] = useLocation(), client = useQueryClient(), books = useBooks(), about = useBookWords();
  const [f, setF] = useState<WriteForm>({ from: q.get('book') || q.get('from') === 'book' ? 'book' : 'none', tool: '', book: q.get('book') ?? '', at: NOWHERE, parts: [], whole: false, how: 'each', count: '3', questions: '10', kind: 'All Types', level: 'medium', minutes: '30', quality: 'premium', fresh: false }), set = (part: Partial<WriteForm>) => setF((x) => ({ ...x, ...part }));
  const [tried, setTried] = useState(false), [state, setState] = useState<State>({ at: 'form' }), job = useBookJob(jobId), left = useRef(false), end = useRef<HTMLDivElement>(null);
  // the place of a book is fixed; only its chapter and part can be chosen
  const ready = (books.data ?? []).filter((b) => b.processingStatus === 'indexed' || (b.chunkCount ?? 0) > 0), book = ready.find((b) => b._id === f.book), home = book && { board: book.board, product: book.productCategory ?? '', cls: classWords(book.class), subject: book.subject }, at = f.from === 'book' ? { ...f.at, ...(home ?? { board: '', product: '', cls: '', subject: '' }) } : f.at;
  const halves = f.from === 'book' && HALF_PRICE.test(at.subject) && !/social|politic|computer|home/i.test(at.subject), form: WriteForm = { ...f, at, quality: f.quality === 'premium-batch' && !halves ? 'premium' : f.quality }, topics = useTopics(at), lists = choicesAt(topics.tree, at), several = f.parts.length > 1 && JOINS.includes(f.tool);
  const badSubject = !at.subject ? '' : isStoryLanguageTool(f.tool) && !isStoryPassageLanguageSubject(at.subject) ? 'This tool is only for English, Hindi and Telugu.' : isLanguageExcludedTool(f.tool) && isStoryPassageLanguageSubject(at.subject) ? 'This tool is not for English, Hindi or Telugu.' : '';
  const wrong = writeMistakes(form, badSubject), fine = !Object.keys(wrong).length, show = (t?: string) => (tried ? t : ''), total = howMany(form), fresh = () => void client.invalidateQueries({ predicate: (x) => [TEXTS, '/api/ai-generator/', `${BOOK_JOBS}/batch`].some((p) => String(x.queryKey[1] ?? '').startsWith(p)) });
  const busy = state.at === 'busy' || Boolean(jobId && !isOver(job.data) && !job.isError), later = jobId ? kept()?.calls ?? [] : [];
  useEffect(() => { left.current = false; return () => { left.current = true; }; }, []);
  useEffect(() => { const k = jobId ? null : kept(); if (k) { set({ from: 'book', book: k.book }); go(`${HERE}?from=book&book=${k.book}&job=${k.job}`, { replace: true }); } }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once: back to the job that was left
  // without a book the server answers only at the end: closing the page loses the answer, not the texts
  useEffect(() => { if (state.at !== 'busy' || f.from === 'book') return; const ask = (e: BeforeUnloadEvent) => e.preventDefault(); addEventListener('beforeunload', ask); return () => removeEventListener('beforeunload', ask); }, [state.at, f.from]);

  const finish = (sum: Sum, more: { error?: string; locked?: Calls } = {}) => { sessionStorage.removeItem(KEPT); fresh(); if (left.current) return; setState({ at: 'end', sum, ...more }); setTimeout(() => { end.current?.focus({ preventScroll: true }); end.current?.scrollIntoView({ block: 'center' }); }); };
  const send = async (calls: Calls, before: Sum, force = false) => {
    let sum = before; const wanted = before.wanted + calls.reduce((n, c) => n + c.wanted, 0);
    for (const [i, c] of calls.entries()) {
      setState({ at: 'busy', line: calls.length > 1 ? `${c.name} (${i + 1} of ${calls.length})` : c.name, sum, wanted });
      try {
        const res = await apiFetch(f.from === 'book' ? `${BOOK_JOBS}/generate-batch` : '/api/ai-generator/generate-batch', { method: 'POST', body: JSON.stringify({ ...c.body, ...(force && { forceUnlock: true }) }) }), a = (await res.json().catch(() => null)) as Answer | null;
        // from a book: wait for the job, also for one that somebody started before
        if (a?.data?.jobId) { keep({ job: a.data.jobId, book: f.book, now: [c], calls: calls.slice(i + 1), sum }); if (!left.current) go(`${HERE}?from=book&book=${f.book}&job=${a.data.jobId}`, { replace: true }); return; }
        if (res.status === 409 || a?.locked || a?.data?.locked) return finish(sum, { locked: calls.slice(i) });
        if (!a) return finish(sum, { error: 'The connection was cut. The server may still be writing: look under Texts in a few minutes before you start again.' });
        if (!a.data?.savedCount && !a.data?.failures?.length && !res.ok) return finish(sum, { error: why(a.message ?? '') });
        sum = plus(sum, withCost(a.data ?? {}), c.wanted, calls.length > 1 ? c.name : '');
      } catch { return finish(sum, { error: 'The connection was cut. The server may still be writing: look under Texts in a few minutes before you start again.' }); }
    }
    finish(sum);
  };
  const start = () => void send(writeCalls(form, lists.parts, toolName(f.tool)), NOTHING);
  useEffect(() => {
    if (!jobId || !(isOver(job.data) || job.isError)) return;
    const k = kept(), rest = k?.job === jobId ? k : null, unsent = rest?.calls.length ? ` Not started yet: ${rest.calls.map((c) => c.name).join(', ')}.` : '', before = rest?.sum ?? NOTHING, d = job.data; go(`${HERE}?from=book${f.book ? `&book=${f.book}` : ''}`, { replace: true });
    if (!isOver(d)) return finish(before, { error: `The app lost sight of this job. It may still be writing: look under Texts in a few minutes before you start again.${unsent}` });
    if (d?.status === 'cancelled') return finish(before, { error: `Somebody stopped this try and started it again.${unsent}` });
    if (!d) return;
    if (d.locked) return finish(before, { locked: [...(rest?.now ?? []), ...(rest?.calls ?? [])] });
    if (!d.result) return finish(before, { error: why(d.error ?? '') });
    const sum = plus(before, withCost(d.result), Number(d.result.batchSize) || Number(d.result.savedCount ?? 0) + Number(d.result.failedCount ?? 0));
    if (rest?.calls.length) void send(rest.calls, sum); else finish(sum, sum.saved || sum.failures.length ? {} : { error: why(d.result.message ?? '') });
  }, [jobId, isOver(job.data), job.isError]); // eslint-disable-line react-hooks/exhaustive-deps

  const place = new URLSearchParams({ ...(f.tool && { toolName: f.tool }), ...(f.tool && at.cls && { classLabel: at.cls, subject: at.subject, topic: at.topic }) });
  return (
    <Sheet note="The AI writes texts in advance. Students and teachers get them at once when they use a tool.">
      <Running />
      {busy ? <Card><div className="part" role="status"><h2>The AI is writing</h2><p><b>{jobId ? job.data?.progress || 'The job starts' : state.at === 'busy' ? state.line : ''}</b></p>{state.at === 'busy' && state.wanted > 0 && <Meter value={Math.max(4, (state.sum.saved / state.wanted) * 100)} label={`${state.sum.saved} of ${state.wanted} texts are ready`} />}<p className="soft">{jobId ? `This takes some minutes. You can leave this page; the texts are saved in any case.${later.length ? ` After it comes: ${later.map((c) => c.name).join(', ')}. That starts when you are on this page.` : ''}` : 'This takes some minutes. Please leave this page open.'}</p></div></Card> : <>
        {state.at === 'end' && <Card><div ref={end} tabIndex={-1} role="status" className="part">
          <h2>{state.locked ? 'The AI is writing about this already' : state.sum.saved ? `${plural(state.sum.saved, 'text')} written${state.sum.saved < state.sum.wanted ? `, ${state.sum.wanted - state.sum.saved} did not work` : ''}` : 'Nothing was written'}</h2>
          {state.locked && <p>Somebody started it, or an earlier try got stuck. Wait some minutes and look under Texts. If nothing new comes, start again.</p>}
          {state.error && <p className="problem">{state.error}</p>}
          {state.sum.saved > 0 && <p>{state.sum.reused === state.sum.saved ? 'There were enough texts about this in the store. Different ones were chosen, for free.' : `It cost about ${rupees(state.sum.inr)}.`}</p>}
          {state.sum.noBook && <p className="problem">No text of the book was found for this. Read the new texts well before anybody uses them, or look at how the book is sorted.</p>}
          {state.sum.failures.length > 0 && <ul className="plain-list">{[...new Set(state.sum.failures)].slice(0, 8).map((x) => <li key={x}>{x}</li>)}</ul>}
          <div className="two">{Boolean(state.locked?.length) && <Button icon={RotateCcw} onClick={() => void send(state.locked!, state.sum, true)}>Stop the old try and start again</Button>}{(state.sum.saved > 0 || state.locked || state.error) && <Link className={buttonClass(state.locked ? 'plain' : 'main')} href={`/super-admin/ai-data?${place}`}>See the texts</Link>}</div>
        </div></Card>}
        <Card><div className="form-grid">
          <div className="whole"><Segment showLabel label="Written from" options={[{ value: 'none', label: 'No book' }, { value: 'book', label: 'A book' }]} value={f.from} onChange={(from) => set({ from, at: NOWHERE, parts: [], quality: 'premium' })} /></div>
          <Select label="What to write" options={TOOL_CHOICES} value={f.tool} error={show(wrong.tool)} onChange={(tool) => set({ tool })} />
          {f.from === 'book' ? <>
            <Select label="Book" placeholder={books.isLoading ? 'Loading' : 'Choose'} options={ready.map((b) => ({ value: b._id, label: b.title, note: [about(b), stateOf(b).id !== 'ready' && stateOf(b).words].filter(Boolean).join(', '), group: classWords(b.class) }))} value={f.book} error={show(wrong.book || wrong.subject)} onChange={(id) => set({ book: id, at: NOWHERE, parts: [] })} />
            <Select label="Chapter" disabled={!book} placeholder={book ? 'Choose' : 'First choose a book'} options={lists.topics.map((value) => ({ value, label: value }))} value={at.topic} error={show(book ? wrong.topic : '')} onChange={(topic) => set({ at: choose(at, 'topic', topic), parts: [] })} />
          </> : <TopicPicks to="topic" at={at} wrong={tried ? wrong : { subject: badSubject }} onChange={(to) => set({ at: to, parts: [] })} />}
          {lists.parts.length > 0 && <div className="whole"><Choices many short label="Parts of the chapter" help="Choose none for texts about the whole chapter." options={lists.parts.map((p) => ({ value: p, title: p }))} value={f.parts} onChange={(parts) => set({ parts: lists.parts.filter((p) => parts.includes(p)) })} /></div>}
          {f.parts.length > 0 && <label className="check whole"><input type="checkbox" checked={f.whole} onChange={(e) => set({ whole: e.target.checked })} />Also texts about the whole chapter</label>}
          {several && <div className="whole"><Segment showLabel label="The chosen parts" options={[{ value: 'each', label: 'Each by itself' }, { value: 'together', label: 'Together in one' }]} value={f.how} onChange={(how) => set({ how })} /></div>}
          <TextField label={targets(form).length > 1 ? 'Texts for each' : 'How many texts'} inputMode="numeric" help="From 1 to 25. Students then do not all get the same." value={f.count} error={show(wrong.count)} onChange={(e) => set({ count: e.target.value })} />
          {COUNTS.includes(f.tool) && <TextField label="Questions in each text" inputMode="numeric" value={f.questions} error={show(wrong.questions)} onChange={(e) => set({ questions: e.target.value })} />}
          {f.from === 'none' && HAS_KIND.includes(f.tool) && <Select label="Kind of questions" options={KINDS} value={f.kind} onChange={(kind) => set({ kind })} />}
          {f.from === 'none' && HAS_LEVEL.includes(f.tool) && <Segment showLabel label="Level" options={['easy', 'medium', 'hard'].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }))} value={f.level} onChange={(level) => set({ level })} />}
          {f.from === 'none' && HAS_TIME.includes(f.tool) && <TextField label="Minutes" inputMode="numeric" value={f.minutes} error={show(wrong.minutes)} onChange={(e) => set({ minutes: e.target.value })} />}
          <div className="whole"><Choices label="Quality" options={Object.entries(QUALITY).filter(([k]) => halves || k !== 'premium-batch').map(([value, x]) => ({ value, ...x }))} value={[form.quality]} onChange={([quality]) => set({ quality })} /></div>
          {f.from === 'none' && <label className="check whole"><input type="checkbox" checked={f.fresh} onChange={(e) => set({ fresh: e.target.checked })} />Write new ones even if there are plenty already</label>}
          <div className="card-actions whole">{fine ? <Sure safe trigger={<Button icon={PenLine}>{`Write ${plural(total, 'text')}`}</Button>} title={`Write ${plural(total, 'text')}?`} note={`${toolName(f.tool)}: ${at.subject}, ${at.topic}. ${f.from === 'book' ? `The AI costs money: about ₹1 for each text at most, so up to ${rupees(total)}.` : 'The AI costs money, usually less than ₹1 for each text. What it cost stands here at the end.'}`} yes="Write them" busy={false} run={(done) => { done(); start(); }} /> : <Button icon={PenLine} onClick={() => setTried(true)}>Write</Button>}</div>
        </div></Card>
      </>}
      <SoFar />
    </Sheet>
  );
}
