import { useState } from 'react';
import { ListTree, Pencil, Plus, Share2, Trash2, Undo2 } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocation, useSearch } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { api, useData } from '../data/api';
import { trouble } from '../data/trouble';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip, IconButton } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { DataTable } from '../kit/DataTable';
import { SearchBox, TextArea, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { plural } from '../lib/text';
import { useSave } from '../data/save';
import { useBoards } from './data';
import { chapterCalls, chapterProblems, chaptersOf, choicesAt, goesWith, linesOf, NOWHERE, subjectsOf, tidy, type ChapterDraft, type TopicCall, type TopicPlace, type TopicRow } from './topic-rules';
import { TopicPicks, TOPICS, useTopics } from './TopicPicks';
import '../shared/office.css';

/** All parts of a subject. The server gives at most 200 at a time. */
function useRows(at: TopicPlace) {
  const path = `${TOPICS}?${new URLSearchParams({ board: at.board, productCategory: at.product, classLabel: at.cls, subject: at.subject, limit: '200' })}`;
  return useQuery({ queryKey: ['v2', path], enabled: Boolean(at.subject), queryFn: async ({ signal }) => {
    const all: TopicRow[] = [];
    for (let page = 1; ; page++) { const { data } = await api<{ data: { items: TopicRow[]; total: number } }>(`${path}&page=${page}`, { signal }); all.push(...data.items); if (!data.items.length || all.length >= data.total) return all; }
  } });
}
/** Sends one change after the other. When one fails the others stay, and the message says so. */
function useCalls() {
  const client = useQueryClient(), { toast } = useToast(), [busy, setBusy] = useState(false);
  return { busy, run: async (calls: TopicCall[], said: string, then: () => void) => {
    setBusy(true); let sent = 0;
    try { for (const c of calls) { await api(c.id ? `${TOPICS}/${c.id}` : TOPICS, { method: c.method, body: c.body }); sent++; } toast({ title: said }); then(); }
    catch (e) { toast({ ...trouble(e), ...(sent && { title: `${sent} of ${plural(calls.length, 'change')} saved` }), variant: 'destructive' }); }
    finally { await client.invalidateQueries({ predicate: (q) => String(q.queryKey[1] ?? '').startsWith(TOPICS) }); setBusy(false); }
  } };
}

const NEW = 'new:';
/** One chapter with its parts, new or stored. A new one may open a new class or subject. */
function ChapterWindow({ rows, start, close }: { rows: TopicRow[]; start: TopicPlace; close: () => void }) {
  const [draft, setDraft] = useState<ChapterDraft>({ name: rows[0]?.topicName ?? '', parts: {}, gone: [], more: '' }), [place, setPlace] = useState(start), [fresh, setFresh] = useState(''), [tried, setTried] = useState(false), set = (part: Partial<ChapterDraft>) => setDraft((d) => ({ ...d, ...part }));
  const { boards, products, tree } = useTopics(place), ours = useBoards().forSchools.map((b) => b.code), calls = useCalls(), isNew = !rows.length, fixed = !isNew || Boolean(start.subject), other = place.subject === NEW, subject = other ? tidy(fresh) : place.subject;
  const wrong = chapterProblems(rows, draft), noPlace = { board: place.board ? '' : 'Choose the board.', cls: place.cls ? '' : 'Choose the class.', subject: subject ? '' : other ? 'Write the subject.' : 'Choose the subject.' }, show = <T extends string | undefined>(t: T) => (tried ? t : undefined), todo = chapterCalls(rows, draft, { ...place, subject });
  const save = () => { setTried(true); if (wrong.name || wrong.more || Object.keys(wrong.parts).length || Object.values(noPlace).some(Boolean)) return; if (!todo.length) return close(); void calls.run(todo, isNew ? 'The chapter is added' : 'The chapter is saved', close); };
  return (
    <Window open side onOpenChange={close} title={isNew ? 'New chapter' : rows[0].topicName} note={fixed ? [place.board, place.cls, place.subject].join(', ') : 'The AI writes and sorts by these chapters.'} footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={calls.busy} onClick={save}>{isNew ? 'Add the chapter' : 'Save'}</Button></>}>
      <div className="form-grid">
        {!fixed && <>
          <Select label="Board" options={[...new Set([...boards, ...ours])].map((value) => ({ value, label: value }))} value={place.board} error={show(noPlace.board)} onChange={(board) => setPlace({ ...NOWHERE, board })} />
          {products.length > 1 && <Select label="Product" options={products.map((p) => ({ value: p.code, label: p.code ? p.label : 'No product' }))} value={place.product} onChange={(product) => setPlace({ ...place, product, subject: '' })} />}
          <Select label="Class" options={[...new Set([...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`), ...choicesAt(tree, place).classes])].map((value) => ({ value, label: value }))} value={place.cls} error={show(noPlace.cls)} onChange={(cls) => setPlace({ ...place, cls, subject: '' })} />
          <Select label="Subject" disabled={!place.cls} placeholder={place.cls ? 'Choose' : 'First choose a class'} options={[...choicesAt(tree, place).subjects.map((value) => ({ value, label: value })), { value: NEW, label: 'A new subject' }]} value={place.subject} error={other ? '' : show(noPlace.subject)} onChange={(s) => setPlace({ ...place, subject: s })} />
          {other && <TextField label="Name of the subject" value={fresh} error={show(noPlace.subject)} onChange={(e) => setFresh(e.target.value)} />}
        </>}
        <div className="whole"><TextField label="Name of the chapter" placeholder="For example: 1. Motion" value={draft.name} error={show(wrong.name)} onChange={(e) => set({ name: e.target.value })} /></div>
        {!isNew && <fieldset className="options-edit whole"><legend>Parts</legend>{rows.map((r, i) => { const gone = draft.gone.includes(r._id); return (
          <div className="option-line" key={r._id}>{gone ? <p className="soft grow">{r.subTopic} goes when you save.</p> : <TextField hideLabel label={`Part ${i + 1}`} value={draft.parts[r._id] ?? r.subTopic} error={show(wrong.parts[r._id])} onChange={(e) => set({ parts: { ...draft.parts, [r._id]: e.target.value } })} />}
            <IconButton icon={gone ? Undo2 : Trash2} label={gone ? `Keep ${r.subTopic}` : `Take out ${r.subTopic}`} onClick={() => set({ gone: gone ? draft.gone.filter((id) => id !== r._id) : [...draft.gone, r._id] })} /></div>); })}</fieldset>}
        <div className="whole"><TextArea rows={isNew ? 7 : 3} label={isNew ? 'Parts' : 'More parts'} help="One on each line." placeholder={'1.1 Distance and displacement\n1.2 Speed and velocity'} value={draft.more} error={show(wrong.more)} onChange={(e) => set({ more: e.target.value })} /></div>
        {linesOf(draft.more).length > 1 && <p className="soft whole">{plural(linesOf(draft.more).length, 'new part')}</p>}
        {!isNew && <div className="card-actions whole"><Sure trigger={<Button look="quiet" icon={Trash2}>Delete this chapter</Button>} title={`Delete ${rows[0].topicName}?`} note={`Its ${plural(rows.length, 'part')} go from every list where a chapter is chosen. Texts that are already written stay. When you add the same names again, the books find them again.`} yes="Delete" busy={calls.busy} run={(done) => void calls.run(rows.map((r) => ({ method: 'DELETE', id: r._id })), 'The chapter is deleted', () => { done(); close(); })} /></div>}
      </div>
    </Window>
  );
}

type Share = { _id: string; board: string; classLabel: string; subject: string; targetCategory: string; sourceCategory: string };
/** Other products can read the chapters and texts of this one, so nothing has to be written twice. */
function ShareWindow({ at, products, close }: { at: TopicPlace; products: { code: string; label: string }[]; close: () => void }) {
  const [to, setTo] = useState<string[]>([]), [subject, setSubject] = useState(at.subject), [cls, setCls] = useState(at.cls), [tried, setTried] = useState(false), { tree } = useTopics(at), lists = choicesAt(tree, { ...at, cls });
  const { data, isError, refetch } = useData<Share[]>(`${TOPICS}/category-shares?${new URLSearchParams({ board: at.board })}`), save = useSave<object>('POST', `${TOPICS}/category-shares`, [TOPICS]), stop = useSave<string>('DELETE', (id) => `${TOPICS}/category-shares/${id}`, [TOPICS]);
  const label = (code: string) => (code ? products.find((p) => p.code === code)?.label ?? code : 'No product'), others = products.filter((p) => p.code && p.code !== at.product);
  return (
    <Window open side onOpenChange={close} title={`Share what ${label(at.product)} has`} note="The other product then shows the same chapters and texts. Nothing is copied." footer={<><Button look="plain" onClick={close}>Close</Button><Button busy={save.busy} onClick={() => { setTried(true); if (cls && to.length) save.run({ board: at.board, classLabel: cls, subject, sourceCategory: at.product, targetCategories: to }, 'It is shared', () => { setTo([]); setTried(false); }); }}>Share</Button></>}>
      <div className="part"><div className="form-grid">
        <Select label="Class" options={lists.classes.map((value) => ({ value, label: value }))} value={cls} error={tried && !cls ? 'Choose the class.' : ''} onChange={(c) => { setCls(c); setSubject(''); }} />
        <Select label="Subject" disabled={!cls} options={[{ value: '', label: 'All subjects' }, ...lists.subjects.map((value) => ({ value, label: value }))]} value={subject} onChange={setSubject} />
        <div className="whole"><Choices many short label="Who may use it" options={others.map((p) => ({ value: p.code, title: p.label }))} value={to} error={tried && !to.length ? 'Choose at least one product.' : ''} onChange={setTo} /></div>
      </div></div>
      <div className="part"><h3>Shared now</h3>{!data ? (isError ? <Failed what="The list" onRetry={() => void refetch()} /> : <Loading rows={2} label="Loading the list" />) : !data.length ? <p className="soft">Nothing is shared on this board.</p> : <ul className="lines-of-text">{data.map((s) => (
        <li key={s._id}><p><b>{label(s.targetCategory)}</b> uses {s.sourceCategory ? label(s.sourceCategory) : 'what has no product'}: {s.classLabel}, {s.subject || 'all subjects'}</p><Button look="plain" small busy={stop.busy} aria-label={`Stop sharing ${s.classLabel} ${s.subject || 'all subjects'} with ${label(s.targetCategory)}`} onClick={() => stop.run(s._id, 'It is not shared any more')}>Stop sharing</Button></li>))}</ul>}</div>
    </Window>
  );
}

/** Chapters that contain the typed words, in all classes. */
function Found({ at, text, open }: { at: TopicPlace; text: string; open: (r: TopicRow) => void }) {
  const { data, isError, refetch } = useData<{ items: TopicRow[]; total: number }>(`${TOPICS}?${new URLSearchParams({ board: at.board, productCategory: at.product, search: text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), limit: '200' })}`);
  if (!data) return isError ? <Failed what="The chapters" onRetry={() => void refetch()} /> : <Loading rows={5} label="Looking" />;
  return <><DataTable<TopicRow> label="Parts" rows={data.items} rowKey={(r) => r._id} empty={<Empty picture="books" title="Nothing found" text="Try other words, or another board." />} columns={[
    { key: 'part', head: 'Part', cell: (r) => <span className="person"><span><b>{r.subTopic}</b><small>{r.topicName}</small></span></span> },
    { key: 'where', head: 'Where', cell: (r) => `${r.classLabel}, ${r.subject}` },
    { key: 'do', head: '', cell: (r) => <Button look="plain" small icon={ListTree} aria-label={`Open ${r.subject} of ${r.classLabel}: ${r.subTopic}`} onClick={() => open(r)}>Open</Button> }]} />
    {data.total > data.items.length && <p className="soft">The first {data.items.length} of {data.total}. More words find less.</p>}</>;
}

export default function Chapters() {
  const q = new URLSearchParams(useSearch()), [, go] = useLocation(), at: TopicPlace = { ...NOWHERE, board: q.get('board') ?? '', product: q.get('product') ?? '', cls: q.get('class') ?? '', subject: q.get('subject') ?? '' };
  const set = (p: TopicPlace, replace = true) => go(`/super-admin/ai-topics?${new URLSearchParams({ board: p.board, ...(p.product && { product: p.product }), ...(p.cls && { class: p.cls }), ...(p.subject && { subject: p.subject }) })}`, { replace });
  const topics = useTopics(at), rows = useRows(at), [typed, setTyped] = useState(''), [edit, setEdit] = useState<string | null>(null), [share, setShare] = useState(false), many = useSave<object, { data: { modifiedCount: number } }>('POST', `${TOPICS}/bulk-delete`, [TOPICS]);
  const text = tidy(typed), chapters = chaptersOf(rows.data ?? []), chosen = chapters.find((c) => c.key === edit), subjects = subjectsOf(topics.tree).filter((s) => !at.cls || s.cls === at.cls), label = (code: string) => topics.products.find((p) => p.code === code)?.label ?? code, own = goesWith(chapters, at.product);
  const what = at.subject ? `${at.subject}, ${at.cls}` : at.cls, parts = at.subject ? own : subjects.reduce((n, s) => n + s.parts, 0);
  return (
    <Sheet note="What the AI writes about: every subject, its chapters and their parts." actions={<>{topics.products.length > 1 && <Button look="plain" icon={Share2} onClick={() => setShare(true)}>Share</Button>}<Button icon={Plus} onClick={() => setEdit('new')}>Add a chapter</Button></>}>
      <Card>
        <div className="pick-line"><TopicPicks anyClass to="subject" at={at} onChange={(p) => { setTyped(''); set(p, !(p.subject && !at.subject)); }} />{!at.subject && <SearchBox label="Chapter or part" value={typed} onChange={setTyped} />}</div>
        {topics.failed ? <Failed what="The chapters" onRetry={topics.retry} /> : at.subject ? (!rows.data ? (rows.isError ? <Failed what="The chapters" onRetry={() => void rows.refetch()} /> : <Loading rows={6} label="Loading the chapters" />)
          : <DataTable label="Chapters" step={40} rows={chapters} rowKey={(c) => c.key} empty={<Empty picture="books" title="No chapters here" text="Add the first chapter of this subject."><Button onClick={() => setEdit('new')}>Add a chapter</Button></Empty>} columns={[
            { key: 'name', head: 'Chapter', cell: (c) => <span className="person"><span><b>{c.name}</b><small>{c.rows.slice(0, 3).map((r) => r.subTopic).join(', ')}{c.rows.length > 3 && ` and ${c.rows.length - 3} more`}</small></span></span> },
            { key: 'parts', head: 'Parts', sort: (c) => c.rows.length, cell: (c) => c.rows.length },
            { key: 'do', head: '', cell: (c) => (c.from === at.product ? <Button look="plain" small icon={Pencil} aria-label={`Change ${c.name}`} onClick={() => setEdit(c.key)}>Change</Button> : <Chip>{c.from ? `From ${label(c.from)}` : 'From: no product'}</Chip>) }]} />)
          : text.length > 1 ? <Found at={at} text={text} open={(r) => { setTyped(''); set({ ...at, cls: r.classLabel, subject: r.subject }, false); }} />
            : !topics.tree ? (at.board || !topics.ready ? <Loading rows={6} label="Loading the chapters" /> : <Empty picture="books" title="No chapters yet" text="Add the first one. Then books can be sorted and the AI can write." />)
              : <DataTable label="Subjects" rows={subjects} rowKey={(s) => `${s.cls}|${s.subject}`} empty={<Empty picture="books" title="No chapters here" text="Add the first one, or choose another board or product." />} columns={[
                { key: 'subject', head: 'Subject', sort: (s) => s.subject, cell: (s) => <span className="person"><span><b>{s.subject}</b><small>{s.cls}</small></span></span> },
                { key: 'chapters', head: 'Chapters', sort: (s) => s.chapters, cell: (s) => s.chapters },
                { key: 'parts', head: 'Parts', sort: (s) => s.parts, cell: (s) => s.parts },
                { key: 'do', head: '', cell: (s) => <Button look="plain" small icon={ListTree} aria-label={`Open ${s.subject} of ${s.cls}`} onClick={() => set({ ...at, cls: s.cls, subject: s.subject }, false)}>Open</Button> }]} />}
        {at.cls && parts > 0 && <div className="card-actions"><Sure trigger={<Button look="quiet" icon={Trash2}>{`Delete ${what}`}</Button>} title={`Delete all chapters of ${what}?`} note={`${at.subject ? `${plural(parts, 'part')} go` : 'They go'} from every list where a chapter is chosen${at.product === 'ALPHA' ? ', also chapters that have no product' : ''}. Chapters that come from another product stay, and so do texts that are already written.`} yes="Delete" busy={many.busy} run={(done) => many.run({ board: at.board, productCategory: at.product, classLabel: at.cls, ...(at.subject && { subject: at.subject }) }, ({ data }) => (data.modifiedCount ? `${plural(data.modifiedCount, 'part')} deleted` : 'There was nothing to delete here'), () => { done(); set({ ...at, cls: at.subject ? at.cls : '', subject: '' }); })} /></div>}
      </Card>
      {(edit === 'new' || chosen) && <ChapterWindow key={edit} rows={chosen?.rows ?? []} start={at} close={() => setEdit(null)} />}
      {share && <ShareWindow at={at} products={topics.products} close={() => setShare(false)} />}
    </Sheet>
  );
}
