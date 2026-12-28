import { useState } from 'react';
import { BookOpen, ChevronRight, Combine, Download, FileText, Trash2 } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { api, useData, type ApiError } from '../data/api';
import { trouble } from '../data/trouble';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, Chip, Head } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { DataTable } from '../kit/DataTable';
import { Segment } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Pages } from '../kit/Pages';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { classWords, plural } from '../lib/text';
import { readAnswer } from '../shared/answer';
import { useSave } from '../data/save';
import { useProducts } from './data';
import { deliveredOf, nextStep, STEPS, upTo, type StepKey, type StoredText } from './text-rules';
import { isForStudents, toolName } from '../shared/tool-names';
import { useTopics } from './TopicPicks';
import { dayWords } from '../lib/dates';
import '../shared/office.css';

/** The server keeps its check of missing sections for ten minutes. After a change here it is asked for a new one, once. */
export const changedAt = { last: 0 }, noteChange = () => { changedAt.last = Date.now(); };
export const TEXTS = '/api/super-admin/ai-tool-generations', HERE = '/super-admin/ai-data';
const HEADS: Record<StepKey, string> = { toolName: 'Tool', classLabel: 'Class', subject: 'Subject', topic: 'Chapter', subtopic: 'Part of the chapter' };
const named = (step: StepKey, value: string) => (step === 'toolName' ? toolName(value) : step === 'classLabel' ? value ? classWords(value) : 'No class' : value || (step === 'subtopic' ? 'Whole chapter' : 'Not said'));
export const placeOf = (t: Pick<StoredText, 'classLabel' | 'subject' | 'topic' | 'subtopic'>) => [t.classLabel && classWords(t.classLabel), t.subject, t.topic, t.subtopic].filter(Boolean).join(', ');
export const dayOf = (t: Pick<StoredText, 'createdAt'>) => dayWords(t.createdAt);
const only = (q: URLSearchParams, ...keys: string[]) => new URLSearchParams([...q].filter(([k]) => keys.includes(k)));
const OPEN = (id: string, name: string, q?: URLSearchParams) => <Link className={buttonClass('plain', true)} href={`${HERE}/${id}${q ? `?${q}` : ''}`} aria-label={`Open ${name}`}><BookOpen aria-hidden="true" />Open</Link>;

/** One level: the tools, their classes, subjects, chapters or parts, with the number of texts. */
function Level({ q, step, go }: { q: URLSearchParams; step: StepKey; go: (q: URLSearchParams) => void }) {
  const { data, isError, refetch } = useData<{ items: { value: string; count: number }[] }>(`${TEXTS}/children?${only(q, 'board', 'productCategory', ...STEPS)}`), [who, setWho] = useState<'student' | 'teacher'>('student');
  if (!data) return isError ? <Failed what="The texts" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the texts" />;
  const tools = step === 'toolName', students = data.items.filter((i) => isForStudents(i.value)), rows = !tools ? data.items : who === 'student' ? students : data.items.filter((i) => !isForStudents(i.value));
  return <>
    {tools && data.items.length > 0 && <div className="found"><Segment label="Whose tools" options={[{ value: 'student', label: `For students (${students.length})` }, { value: 'teacher', label: `For teachers (${data.items.length - students.length})` }]} value={who} onChange={setWho} /></div>}
    <DataTable key={step + who} label={HEADS[step]} step={40} rows={rows} rowKey={(r) => r.value || '-'} empty={<Empty picture="books" title="No texts here" text="Nothing is written yet for this choice. Texts appear here when they are written, or when a student or teacher asks for one." />} columns={[
      { key: 'name', head: HEADS[step], sort: (r) => named(step, r.value), cell: (r) => <b>{named(step, r.value)}</b> },
      { key: 'count', head: 'Texts', sort: (r) => r.count, cell: (r) => r.count.toLocaleString('en-IN') },
      { key: 'do', head: '', cell: (r) => <Button look="plain" small icon={ChevronRight} aria-label={`Open ${named(step, r.value)}`} onClick={() => { const to = new URLSearchParams(q); to.set(step, r.value); go(to); }}>Open</Button> }]} />
  </>;
}

/** All texts of the list at once: one PDF, or gone. One after the other goes over the same road as a single text, so it works for every kind of text. */
function AllOfThem({ list, total, name }: { list: string; total: number; name: string }) {
  const [busy, setBusy] = useState<'pdf' | 'delete' | null>(null), [sent, setSent] = useState(0), client = useQueryClient(), { toast } = useToast();
  const pdf = async () => {
    setBusy('pdf');
    try { const [{ data }, { downloadGenerationsPdf }] = await Promise.all([api<{ data: { records: StoredText[] } }>(`${TEXTS}/export-bundle?${list}&maxDocs=500`), import('@/components/super-admin/ai-tool-generations/pdf-utils')]); await downloadGenerationsPdf(name, data.records.map((r) => ({ ...r, toolDisplayName: toolName(r.toolName), record: r as unknown as Record<string, unknown> }))); toast({ title: `${plural(data.records.length, 'text')} in one PDF`, description: total > data.records.length ? `The first ${data.records.length} of ${total}.` : undefined }); }
    catch (e) { toast({ title: 'The PDF could not be made', description: (e as Error).message, variant: 'destructive' }); }
    setBusy(null);
  };
  const remove = async (done: () => void) => {
    setBusy('delete'); setSent(0); let gone = 0, problem: unknown;
    try {
      const ids: string[] = [];
      for (let page = 1; ; page++) { const { data } = await api<{ data: { items: StoredText[]; total: number } }>(`${TEXTS}/records?${list}&limit=100&page=${page}`); ids.push(...data.items.map((t) => t._id)); if (!data.items.length || ids.length >= data.total) break; }
      for (const id of ids) { try { await api(`${TEXTS}/document/${id}`, { method: 'DELETE' }); gone++; setSent(gone); } catch (e) { problem = e; if (!(e as ApiError).status) break; } }
    } catch (e) { problem = e; }
    noteChange(); setBusy(null); done();
    toast(problem ? { ...trouble(problem), title: `${gone} of ${plural(total, 'text')} deleted`, variant: 'destructive' } : { title: `${plural(gone, 'text')} deleted` });
    void client.invalidateQueries({ predicate: (x) => String(x.queryKey[1] ?? '').startsWith(TEXTS) });
  };
  return <div className="card-actions"><Button look="plain" icon={Download} busy={busy === 'pdf'} disabled={busy === 'delete'} onClick={() => void pdf()}>{`All ${total} in one PDF`}</Button>
    <Sure trigger={<Button look="quiet" icon={Trash2} disabled={Boolean(busy)}>{`Delete all ${total}`}</Button>} title={`Delete all ${plural(total, 'text')}?`} note={busy === 'delete' ? `${sent} of ${total} are deleted. Please wait.` : `${name}. They are gone for good. When a student or teacher asks for one, the AI writes it again, and that costs money.`} yes={`Delete all ${total}`} busy={busy === 'delete'} run={(done) => void remove(done)} /></div>;
}

/** The texts of one part. */
function Records({ q }: { q: URLSearchParams }) {
  const [page, setPage] = useState(1), { data, isError, refetch } = useData<{ items: StoredText[]; total: number; limit: number }>(`${TEXTS}/records?${only(q, 'board', 'productCategory', ...STEPS)}&page=${page}`), products = useProducts(true).data ?? [];
  if (!data) return isError ? <Failed what="The texts" onRetry={() => void refetch()} /> : <Loading rows={5} label="Loading the texts" />;
  const title = (t: StoredText) => readAnswer(t.toolName, { content: t.content, rawData: deliveredOf(t) }, t.topic || toolName(t.toolName)).title, pages = Math.ceil(data.total / data.limit);
  return <>
    <DataTable<StoredText> label="Texts" step={25} rows={data.items} rowKey={(t) => t._id} empty={<Empty picture="books" title="No texts here" text="They may have been deleted." />} columns={[
      { key: 'title', head: 'Text', cell: (t) => <span className="person"><span><b>{title(t)}</b><small>{[dayOf(t), t.board, t.productCategory && (products.find((p) => p.code === t.productCategory)?.label ?? t.productCategory), t.metadata?.bookTitle ? `from ${t.metadata.bookTitle}` : t.sourceType === 'book_rag' ? 'from a book' : ''].filter(Boolean).join(', ')}</small></span></span> },
      { key: 'state', head: 'State', cell: (t) => (t.metadata?.mergedInto ? <Chip>Put away</Chip> : t.sectionGap?.complete === false ? <Chip tone="warn">{plural(t.sectionGap.missingSections?.length || 1, 'section')} missing</Chip> : <Chip tone="ok">Complete</Chip>) },
      { key: 'do', head: '', cell: (t) => OPEN(t._id, title(t), q) }]} />
    <Pages page={page} pages={pages} onChange={setPage} back="Newer" on="Older" />
    {data.total > 1 && <AllOfThem list={only(q, 'board', 'productCategory', ...STEPS).toString()} total={data.total} name={[toolName(q.get('toolName') ?? ''), q.get('classLabel') && classWords(q.get('classLabel')!), q.get('subject'), q.get('topic'), q.get('subtopic')].filter(Boolean).join(', ')} />}
  </>;
}

type Gaps = { totalScanned: number; byTool: Record<string, { incompleteCount: number; items: StoredText[] }> };
/** Texts that lack a section the tool should have. Such a text may never be shown to a student. */
function Missing({ q }: { q: URLSearchParams }) {
  const board = q.get('board') ?? '', { data, isError, refetch } = useData<Gaps>(`${TEXTS}/section-gap-summary?limit=200${board ? `&board=${encodeURIComponent(board)}` : ''}${changedAt.last ? `&refresh=1&after=${changedAt.last}` : ''}`, { staleTime: 600_000 });
  if (!data) return isError ? <Failed what="The check" onRetry={() => void refetch()} /> : <Loading rows={5} label="Checking the texts. The first time takes up to a minute." />;
  const rows = Object.values(data.byTool).flatMap((t) => t.items), all = Object.values(data.byTool).reduce((n, t) => n + t.incompleteCount, 0);
  return <>
    <Head title={all ? `${plural(all, 'text')} with something missing` : 'Every checked text is complete'} note={`${data.totalScanned.toLocaleString('en-IN')} of the newest texts were checked.`} />
    {rows.length > 0 && <DataTable<StoredText> label="Texts with missing sections" rows={rows} rowKey={(t) => t._id} empty={null} columns={[
      { key: 'tool', head: 'Text', sort: (t) => toolName(t.toolName), cell: (t) => <span className="person"><span><b>{toolName(t.toolName)}</b><small>{placeOf(t)}</small></span></span> },
      { key: 'gap', head: 'Missing', cell: (t) => (t.sectionGap?.missingSections ?? []).join(', ') || 'The whole text' },
      { key: 'do', head: '', cell: (t) => OPEN(t._id, `${toolName(t.toolName)}, ${placeOf(t)}`, only(q, 'board', 'show')) }]} />}
    {all > rows.length && <p className="soft found">The first {rows.length} of {all}. Delete or write some again, then the next ones come.</p>}
  </>;
}

type Member = StoredText & { title: string; preview: string; questionCount: number };
type Group = { groupId: string; toolName: string; classLabel: string; subject: string; topic: string; subtopic: string; similarity: number; count: number; suggestedPrimaryId: string; members: Member[] };
type Twins = { totalGroups: number; totalExtraRecords: number; scannedRecords: number; groups: Group[] };
function Compare({ group, close }: { group: Group; close: () => void }) {
  const [stay, setStay] = useState(group.suggestedPrimaryId), save = useSave<object>('POST', `${TEXTS}/duplicates/merge`, [TEXTS]);
  return (
    <Window open side onOpenChange={close} title="Which one stays?" note={`${toolName(group.toolName)}: ${placeOf(group)}`} footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={() => save.run({ primaryId: stay, duplicateIds: group.members.map((m) => m._id).filter((id) => id !== stay) }, 'One stays, the rest is put away', () => { noteChange(); close(); })}>Keep this one</Button></>}>
      <Choices label="Texts" help="The others are put away: students and teachers do not get them any more." options={group.members.map((m) => ({ value: m._id, title: m.title, note: <>{[dayOf(m), m.questionCount > 0 && plural(m.questionCount, 'question'), m._id === group.suggestedPrimaryId && 'the most complete one'].filter(Boolean).join(', ')}<span className="quote start">{m.preview.replace(/#{1,6} /g, '')}</span></>, end: <a className={buttonClass('quiet', true)} href={`${HERE}/${m._id}`} target="_blank" rel="noreferrer" aria-label={`Read ${m.title} in a new tab`}>Read</a> }))} value={[stay]} onChange={([v]) => setStay(v)} />
    </Window>
  );
}
function Twice({ q }: { q: URLSearchParams }) {
  const board = q.get('board') ?? '', scope: Record<string, string> = board ? { board } : {}, { data, isError, refetch } = useData<Twins>(`${TEXTS}/duplicates?${new URLSearchParams({ limit: '200', ...scope })}`), [open, setOpen] = useState<Group | null>(null), all = useSave<object, { data: { archivedCount: number; failures?: unknown[] } }>('POST', `${TEXTS}/duplicates/merge-all`, [TEXTS]);
  if (!data) return isError ? <Failed what="The search" onRetry={() => void refetch()} /> : <Loading rows={5} label="Comparing the texts" />;
  return <>
    <Head title={data.totalGroups ? `${plural(data.totalExtraRecords, 'text')} too many` : 'No text is there twice'} note={`${data.scannedRecords.toLocaleString('en-IN')} texts compared. Only texts of the same tool and the same part count.`}>
      {data.totalGroups > 0 && <Sure trigger={<Button look="plain" icon={Combine}>Clear all up</Button>} title="Keep one of each?" note={`In ${plural(data.totalGroups, 'group')} the most complete text stays. ${plural(data.totalExtraRecords, 'other text')} ${data.totalExtraRecords === 1 ? 'is' : 'are'} put away. The app has no button to bring them back.`} yes="Clear all up" busy={all.busy} run={(done) => all.run(scope, ({ data: d }) => (d.failures?.length ? { title: `${plural(d.archivedCount, 'text')} put away, ${plural(d.failures.length, 'group')} did not work`, description: 'Those are still in the list.', variant: 'destructive' } : `${plural(d.archivedCount, 'text')} put away, of each one stays`), () => { noteChange(); done(); })} />}</Head>
    {data.groups.length > 0 && <DataTable<Group> label="Texts that are there twice" rows={data.groups} rowKey={(g) => g.groupId} empty={null} columns={[
      { key: 'title', head: 'Text', sort: (g) => toolName(g.toolName), cell: (g) => <span className="person"><span><b>{toolName(g.toolName)}</b><small>{placeOf(g)}</small></span></span> },
      { key: 'count', head: 'How often', sort: (g) => g.count, cell: (g) => `${g.count} times` },
      { key: 'same', head: 'The same', wideOnly: true, sort: (g) => g.similarity, cell: (g) => `${Math.round(g.similarity * 100)}%` },
      { key: 'do', head: '', cell: (g) => <Button look="plain" small icon={FileText} aria-label={`Compare ${toolName(g.toolName)}: ${placeOf(g)}`} onClick={() => setOpen(g)}>Compare</Button> }]} />}
    {data.totalGroups > data.groups.length && <p className="soft found">The first {data.groups.length} of {data.totalGroups} groups.</p>}
    {open && <Compare group={open} close={() => setOpen(null)} />}
  </>;
}

const VIEWS = { all: 'All texts', missing: 'Something missing', twice: 'There twice' };
export default function Texts() {
  const q = new URLSearchParams(useSearch()), [, setPlace] = useLocation(), show = (q.get('show') && q.get('show')! in VIEWS ? q.get('show') : 'all') as keyof typeof VIEWS, go = (to: URLSearchParams, replace = false) => setPlace(`${HERE}${to.size ? `?${to}` : ''}`, { replace });
  const board = q.get('board') ?? '', { boards } = useTopics({ board: '', product: '' }), products = useData<{ items: { value: string; count: number }[] }>(`${TEXTS}/product-categories${board ? `?board=${encodeURIComponent(board)}` : ''}`, { enabled: show === 'all' }).data?.items ?? [], names = useProducts(true).data ?? [], step = nextStep(q), chosen = STEPS.slice(0, step ? STEPS.indexOf(step) : STEPS.length);
  const set = (key: string, value: string | null) => { const to = upTo(q, 'classLabel'); if (value === null) to.delete(key); else to.set(key, value); if (key === 'board') to.delete('productCategory'); go(to, true); };
  return (
    <Sheet note="Everything the AI wrote for students and teachers. They get these texts when they use an AI tool.">
      <Card>
        <div className="find-line"><Segment label="What to show" options={Object.entries(VIEWS).map(([value, label]) => ({ value: value as keyof typeof VIEWS, label }))} value={show} onChange={(v) => { const to = only(q, 'board'); if (v !== 'all') to.set('show', v); go(to); }} />
          <Select hideLabel label="Board" options={[{ value: '', label: 'All boards' }, ...boards.map((value) => ({ value, label: value }))]} value={board} onChange={(v) => set('board', v || null)} />
          {show === 'all' && products.length > 1 && <Select hideLabel label="Product" options={[{ value: '*', label: 'All products' }, ...products.map((p) => ({ value: p.value || '-', label: `${p.value ? names.find((n) => n.code === p.value)?.label ?? p.value : 'No product'} (${p.count.toLocaleString('en-IN')})` }))]} value={q.has('productCategory') ? q.get('productCategory') || '-' : '*'} onChange={(v) => set('productCategory', v === '*' ? null : v === '-' ? '' : v)} />}</div>
        {show === 'missing' ? <Missing q={q} /> : show === 'twice' ? <Twice q={q} /> : <>
          {chosen.length > 0 && <nav className="path" aria-label="Where you are"><Button look="quiet" small onClick={() => go(upTo(q, 'toolName'))}>All tools</Button>{chosen.map((s, i) => { const name = named(s, q.get(s) ?? ''), next = STEPS[i + 1]; return <span key={s}><ChevronRight aria-hidden="true" />{next && i < chosen.length - 1 ? <Button look="quiet" small onClick={() => go(upTo(q, next))}>{name}</Button> : <b aria-current="page">{name}</b>}</span>; })}</nav>}
          {step ? <Level key={q.toString()} q={q} step={step} go={go} /> : <Records key={q.toString()} q={q} />}
        </>}
      </Card>
    </Sheet>
  );
}
