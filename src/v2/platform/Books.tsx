import { useEffect, useRef, useState } from 'react';
import { BookOpen, FolderDown, Plus } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useLocation } from 'wouter';
import { bookSourceLabel } from '@/lib/book-labels';
import { useToast } from '@/hooks/use-toast';
import { useData } from '../data/api';
import { sendFile } from '../data/upload';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, Chip, Meter } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { DataTable } from '../kit/DataTable';
import { SearchBox, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Upload } from '../kit/Upload';
import { classWords, plural, typedWords } from '../lib/text';
import { COST, isBusy, stateOf, type Book } from './book-rules';
import { useSave } from '../data/save';
import { useTyped } from '../shared/address';
import { useProducts } from './data';
import { NOWHERE, type TopicPlace } from './topic-rules';
import { TopicPicks } from './TopicPicks';
import '../shared/office.css';

export const BOOKS = '/api/book-knowledge';
/** All books. While one is being read the list looks again every few seconds. */
export const useBooks = () => useData<Book[]>(`${BOOKS}/books`, { refetchInterval: (q) => (q.state.data?.data.some(isBusy) ? 4000 : false) });
export function useBookWords() {
  const products = useProducts(true).data ?? [];
  return (b: Pick<Book, 'board' | 'class' | 'subject' | 'productCategory' | 'source'>) => [b.board, classWords(b.class), b.subject, b.productCategory && (products.find((p) => p.code === b.productCategory)?.label ?? b.productCategory), bookSourceLabel(b.source)].filter(Boolean).join(', ');
}
const KINDS = ['textbook', 'coaching', 'notes', 'question_bank', 'proprietary'].map((value) => ({ value, label: value === 'proprietary' ? 'Our own book' : bookSourceLabel(value) }));

function AddBook({ close }: { close: () => void }) {
  const [title, setTitle] = useState(''), [at, setAt] = useState<TopicPlace>(NOWHERE), [source, setSource] = useState('textbook'), [file, setFile] = useState<File | null>(null), [tried, setTried] = useState(false), [error, setError] = useState(''), [percent, setPercent] = useState<number | null>(null);
  const stop = useRef(new AbortController()), client = useQueryClient(), { toast } = useToast(), [, go] = useLocation(), noTitle = title.trim() ? '' : 'Write the name.', wrong = { board: at.board ? '' : 'Choose the board.', cls: at.cls ? '' : 'Choose the class.', subject: at.subject ? '' : 'Choose the subject.' };
  useEffect(() => { const s = stop.current = new AbortController(); return () => s.abort(); }, []);
  const send = async () => {
    setTried(true); if (!file) setError('Choose a file.');
    if (!file || noTitle || Object.values(wrong).some(Boolean)) return;
    setPercent(0); setError('');
    try {
      const { data } = await sendFile<{ data: Book }>(file, setPercent, stop.current.signal, { path: `${BOOKS}/books/upload`, field: 'file', more: { title: title.trim(), board: at.board, class: at.cls, subject: at.subject, source, ...(at.topic && { topic: at.topic }), ...(at.part && { subtopic: at.part }), ...(at.product && { productCategory: at.product }) } });
      await client.invalidateQueries({ predicate: (q) => String(q.queryKey[1] ?? '').startsWith(BOOKS) });
      toast({ title: 'The book is sent. Reading it takes a few minutes.' }); go(`/super-admin/books/${data._id}`);
    } catch (e) { if (!stop.current.signal.aborted) setError((e as Error).message); setPercent(null); }
  };
  return (
    <Window open side onOpenChange={close} title="Add a book" note={`The AI writes from the books you add here. ${COST}`} footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={percent !== null} onClick={() => void send()}>Add the book</Button></>}>
      <div className="form-grid">
        <div className="whole"><TextField label="Name" placeholder="For example: Science 9, volume 1" value={title} error={tried ? noTitle : ''} onChange={(e) => setTitle(e.target.value)} /></div>
        <TopicPicks at={at} onChange={setAt} wrong={tried ? wrong : {}} /><Select label="Kind" options={KINDS} value={source} onChange={setSource} />
        <div className="whole"><Upload label="File" accept={['.pdf', '.docx', '.txt']} words="PDF, Word or text" maxMb={80} locked={percent !== null} items={file ? [{ id: 'f', name: file.name, bytes: file.size, percent: percent ?? undefined }] : []} error={error} onAdd={([f]) => { setFile(f); setError(''); if (!title) setTitle(f.name.replace(/\.\w+$/, '').replace(/[_-]+/g, ' ')); }} onRemove={() => setFile(null)} onError={setError} /></div>
        <p className="soft whole">Leave the chapter open for a whole book. Choose one when the file is only that chapter.</p>
      </div>
    </Window>
  );
}

type FromContent = { contentId: string; title: string; type: string; board: string; classNumber: string; subjectName: string; topic?: string; imported: boolean };
type Took = { data: { contentId: string; success: boolean; title?: string; message?: string }[]; summary: { imported: number } };
/** Books that already stand under Content: the same file, no second upload. */
function TakeBooks({ close }: { close: () => void }) {
  const { data, isError, refetch } = useData<FromContent[]>(`${BOOKS}/importable-content`), [ids, setIds] = useState<string[]>([]), [typed, setTyped] = useTyped(), [bad, setBad] = useState<Took['data']>([]), take = useSave<{ contentIds: string[] }, Took>('POST', `${BOOKS}/books/import-from-content/bulk`, [BOOKS]);
  const open = data?.filter((c) => !c.imported) ?? [], words = typedWords(typed), of = (c: FromContent) => [c.type, c.board, c.classNumber && classWords(c.classNumber), c.subjectName, c.topic].filter(Boolean).join(', ');
  const list = open.filter((c) => ids.includes(c.contentId) || words.every((w) => `${c.title} ${of(c)}`.toLowerCase().includes(w)));
  return (
    <Window open side onOpenChange={close} title="Take books from the content" note="Books and notes that students already have. The AI reads the same file." footer={<><Button look="plain" onClick={close}>{bad.length ? 'Close' : 'Cancel'}</Button><Button busy={take.busy} disabled={!ids.length} onClick={() => take.run({ contentIds: ids }, 'The app reads them now', (r) => { const failed = r.data.filter((x) => !x.success); setBad(failed); setIds(failed.map((x) => x.contentId)); if (!failed.length) close(); })}>{ids.length ? `Take ${plural(ids.length, 'book')}` : 'Take'}</Button></>}>
      {!data ? (isError ? <Failed what="The content" onRetry={() => void refetch()} /> : <Loading rows={5} label="Loading the content" />) : !open.length ? <Empty picture="books" title={data.length ? 'All of them are here already' : 'No books in the content yet'} text={data.length ? `${plural(data.length, 'book')} from the content can be used by the AI.` : 'Upload a PDF under Content first, or add a book here.'} /> : <div className="part">
        {bad.length > 0 && <div role="alert"><p><b>{plural(bad.length, 'book')} could not be taken</b></p><ul className="plain-list">{bad.map((b) => <li key={b.contentId}>{b.title}: {b.message}</li>)}</ul></div>}
        {open.length > 8 && <SearchBox label="Name, class or subject" value={typed} onChange={setTyped} />}
        <Choices many label="Which ones" help={data.length > open.length ? `${data.length - open.length} more are here already.` : undefined} options={list.slice(0, 60).map((c) => ({ value: c.contentId, title: c.title, note: of(c) }))} value={ids} onChange={setIds} />
        {list.length > 60 && <p className="soft">{plural(list.length - 60, 'more book')}. Write a word above to find them.</p>}
      </div>}
    </Window>
  );
}

export default function Books() {
  const { data, isError, refetch } = useBooks(), about = useBookWords(), [open, setOpen] = useState<'add' | 'take' | null>(null), [find, setFind] = useState({ typed: '', cls: '', state: '' }), set = (part: Partial<typeof find>) => setFind({ ...find, ...part });
  const words = typedWords(find.typed), all = data ?? [], states = new Map(all.map((b) => [stateOf(b).id, stateOf(b).words])), classes = [...new Set(all.map((b) => b.class))].sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
  const list = all.filter((b) => (!find.cls || b.class === find.cls) && (!find.state || stateOf(b).id === find.state) && words.every((w) => `${b.title} ${b.sourceTitle ?? ''} ${about(b)}`.toLowerCase().includes(w)));
  return (
    <Sheet note="The books the AI writes from, sorted into your chapters." actions={<><Button look="plain" icon={FolderDown} onClick={() => setOpen('take')}>From the content</Button><Button icon={Plus} onClick={() => setOpen('add')}>Add a book</Button></>}>
      <Card>
        {!data ? (isError ? <Failed what="The books" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the books" />) : <>
          {all.length > 0 && <div className="find-line"><SearchBox label="Name, subject or board" value={find.typed} onChange={(typed) => set({ typed })} /><Select hideLabel label="Class" options={[{ value: '', label: 'All classes' }, ...classes.map((c) => ({ value: c, label: classWords(c) }))]} value={find.cls} onChange={(cls) => set({ cls })} /><Select hideLabel label="State" options={[{ value: '', label: 'Any state' }, ...[...states].map(([value, label]) => ({ value, label }))]} value={find.state} onChange={(state) => set({ state })} /></div>}
          <DataTable<Book> label="Books" rows={list} rowKey={(b) => b._id} empty={<Empty picture="books" title={all.length ? 'No book fits' : 'No books yet'} text={all.length ? 'Try other words, or another class.' : 'Add the first book. Then the AI can write lessons and questions from it.'}>{!all.length && <Button onClick={() => setOpen('add')}>Add a book</Button>}</Empty>} columns={[
            { key: 'title', head: 'Book', sort: (b) => b.title, cell: (b) => <span className="person"><span><b>{b.title}</b><small>{about(b)}</small></span></span> },
            { key: 'state', head: 'State', sort: (b) => stateOf(b).words, cell: (b) => <span className="book-state"><Chip tone={stateOf(b).tone}>{stateOf(b).words}</Chip>{isBusy(b) && <Meter value={b.indexProgress?.percent ?? 0} label={`Reading ${b.title}`} />}</span> },
            { key: 'parts', head: 'Parts with text', sort: (b) => (b.curriculumMapping?.totalSubtopics ? (b.curriculumMapping.mappedSubtopics ?? 0) / b.curriculumMapping.totalSubtopics : null), cell: (b) => (b.curriculumMapping?.totalSubtopics ? `${b.curriculumMapping.mappedSubtopics ?? 0} of ${b.curriculumMapping.totalSubtopics}` : '–') },
            { key: 'used', head: 'Written from it', wideOnly: true, sort: (b) => b.generationStats?.totalGenerations ?? 0, cell: (b) => (b.generationStats?.totalGenerations ?? 0).toLocaleString('en-IN') },
            { key: 'do', head: '', cell: (b) => <Link className={buttonClass('plain', true)} href={`/super-admin/books/${b._id}`} aria-label={`Open ${b.title}`}><BookOpen aria-hidden="true" />Open</Link> }]} /></>}
      </Card>
      {open === 'add' && <AddBook close={() => setOpen(null)} />}{open === 'take' && <TakeBooks close={() => setOpen(null)} />}
    </Sheet>
  );
}
