import { useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, History, PenLine, RefreshCw, Shuffle, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { useQueryClient } from '@tanstack/react-query';
import { useData } from '../data/api';
import { Link, useLocation, useParams, useSearch } from 'wouter';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, Chip, Head, Meter } from '../kit/basics';
import { Segment } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { plural } from '../lib/text';
import { Facts } from '../shared/Facts';
import { BookSearch } from './BookSearch';
import { BookSort } from './BookSort';
import { BookText } from './BookText';
import { BookParts } from './BookParts';
import { BOOKS, useBooks, useBookWords } from './Books';
import { changeWords, checkWords, COST, damaged, isBusy, linesOf, stateOf, toCheck, type Book, type MapAnswer } from './book-rules';
import { useSave } from '../data/save';
import '../shared/office.css';

type View = 'check' | 'parts' | 'text' | 'search';

function Changes({ map, close }: { map: MapAnswer; close: () => void }) {
  return <Window open onOpenChange={close} title="What was changed" footer={<Button onClick={close}>Close</Button>}>{map.auditLog?.length ? <ul className="plain-list">{map.auditLog.map((a, i) => { const { title, note } = changeWords(a, map.sections); return <li key={i}><b>{title}</b>{note && `: ${note}`}<br /><span className="soft">{[a.at && format(new Date(a.at), 'd MMM yyyy, h:mm a'), a.actor].filter(Boolean).join(', ')}</span></li>; })}</ul> : <Empty title="Nothing yet" text="What you and others change in this book will stand here." />}</Window>;
}

/** How well the app understood the book: what is good, and what still needs a person. */
function Health({ book, map }: { book: Book; map: MapAnswer }) {
  const [changes, setChanges] = useState(false), again = useSave<object>('POST', `${BOOKS}/books/${book._id}/curriculum-mapping/remap`, [BOOKS]), { mapping: m, pipeline } = map, state = stateOf({ ...book, curriculumMapping: m }), gates = m.gates ?? [], bad = gates.filter((g) => !g.pass), unknown = m.status === 'no_curriculum';
  return (
    <Card>
      <Head title="How well it is sorted" note={gates.length ? `${gates.length - bad.length} of ${gates.length} checks are good` : undefined}><Chip tone={state.tone}>{state.words}</Chip></Head>
      <Facts items={[['Chapters', m.totalTopics ? `${m.mappedTopics ?? 0} of ${m.totalTopics}` : null], ['Parts with text', m.totalSubtopics ? `${m.mappedSubtopics ?? 0} of ${m.totalSubtopics}` : null], ['Text that found its place', m.coverage == null ? null : `${Math.round(m.coverage * 100)}%`], ['Pieces of text', (m.chunkCount || book.chunkCount || 0).toLocaleString('en-IN')], ['Kept from the AI', m.formulaHeldBackChunks ? plural(m.formulaHeldBackChunks, 'piece') : null], ['Written from it', plural(book.generationStats?.totalGenerations ?? 0, 'item')]]} />
      <ul className="checks">
        {unknown && <li><CircleAlert className="mark-warn" aria-hidden="true" />The app has no chapters for this board, class and subject yet. Add them under Chapters, then sort the book again.</li>}
        {pipeline?.needsReindex && <li><CircleAlert className="mark-warn" aria-hidden="true" />This book was read before the app learned to read better. Read it again to get cleaner text.</li>}
        {pipeline?.needsRemap && <li><CircleAlert className="mark-warn" aria-hidden="true" />This book was sorted with older rules. Sort it again.</li>}
        {map.embeddingHealth?.hashFallback && <li><CircleAlert className="mark-warn" aria-hidden="true" />The search in this book is only a simple one, because the search service was away. Read the book again later.</li>}
        {!unknown && [...bad, ...gates.filter((g) => g.pass)].map((g) => { const Mark = g.pass ? CircleCheck : CircleAlert; return <li key={g.key}><Mark className={g.pass ? 'mark-ok' : 'mark-warn'} aria-hidden="true" />{checkWords(g)}</li>; })}
      </ul>
      <div className="card-actions"><Sure safe trigger={<Button look="plain" icon={Shuffle}>Sort again</Button>} title="Sort the book again?" note={`The app puts the text into the chapters once more. What you sorted by hand stays. It takes a few minutes; the AI goes on with the old order until then. ${COST}`} yes="Sort again" busy={again.busy} run={(done) => again.run({}, 'The app sorts the book again', done)} /><Button look="quiet" icon={History} onClick={() => setChanges(true)}>What was changed</Button></div>
      {changes && <Changes map={map} close={() => setChanges(false)} />}
    </Card>
  );
}

export default function BookPage() {
  const { id } = useParams<{ id: string }>(), [, go] = useLocation(), asked = new URLSearchParams(useSearch()).get('show') as View | null, books = useBooks(), about = useBookWords(), book = books.data?.find((b) => b._id === id), path = `${BOOKS}/books/${id}`, client = useQueryClient();
  const busy = Boolean(book && isBusy(book)), has = Boolean(book && (book.processingStatus === 'indexed' || book.chunkCount)), map = useData<MapAnswer>(`${path}/curriculum-mapping`, { enabled: has }), was = useRef(false);
  const again = useSave<object>('POST', `${path}/reindex`, [BOOKS]), gone = useSave<void>('DELETE', path, [BOOKS]);
  useEffect(() => { if (was.current && !busy) void client.invalidateQueries({ predicate: (q) => String(q.queryKey[1] ?? '').startsWith(`${path}/`) }); was.current = busy; }, [busy]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!book) return <Sheet back={['/super-admin/books', 'All books']}><Card>{books.isError ? <Failed what="The book" onRetry={() => void books.refetch()} /> : books.data ? <Empty picture="books" title="This book is not here any more" text="It may have been taken out." /> : <Loading rows={6} label="Loading the book" />}</Card></Sheet>;
  const open = map.data ? toCheck(map.data.sections).length + damaged(map.data).length : 0, gaps = map.data ? linesOf(map.data).filter((l) => l.state === 'gap').length : 0, view: View = asked ?? (open ? 'check' : 'parts');
  return (
    <Sheet title={book.title} back={['/super-admin/books', 'All books']} note={[about(book), book.sourceTitle !== book.title && book.sourceTitle].filter(Boolean).join(', ')} actions={<>
      {has && <Link className={buttonClass('plain')} href={`/super-admin/ai-generator?book=${id}`}><PenLine aria-hidden="true" />Write from it</Link>}
      <Sure trigger={<Button look="quiet" icon={Trash2}>Take out</Button>} title={`Take ${book.title} out?`} note="The AI cannot write from this book any more, and what you sorted by hand is lost. What was written from it stays, and so does the file under Content." yes="Take out" busy={gone.busy} run={(done) => gone.run(undefined, 'The book is taken out', () => { done(); go('/super-admin/books'); })} />
      {!busy && <Sure safe trigger={<Button look="plain" icon={RefreshCw}>Read again</Button>} title="Read the book again?" note={`The app reads the file from the start and sorts the text again. What you sorted by hand stays. ${COST}`} yes="Read again" busy={again.busy} run={(done) => again.run({ contentId: book.contentId }, 'The app reads the book again', done)} />}</>}>
      {(busy || book.processingError || book.ocrUnreadablePages?.length) ? <Card>
        {busy && <div className="part" aria-live="polite"><p><b>{book.indexProgress?.label || 'The book is waiting for its turn'}</b></p><Meter value={book.indexProgress?.percent ?? 0} label="How much is read" /><p className="soft">{book.chunkCount ? 'Until this is finished, the AI works with the text from before.' : 'This takes a few minutes. You can leave this page.'}</p></div>}
        {!busy && book.processingError && <p className="problem"><CircleAlert aria-hidden="true" />{book.processingError}</p>}
        {Boolean(book.ocrUnreadablePages?.length) && <p className="soft">{plural(book.ocrUnreadablePages!.length, 'page')} could not be read: {book.ocrUnreadablePages!.slice(0, 30).join(', ')}{book.ocrUnreadablePages!.length > 30 && ' and more'}</p>}
      </Card> : null}
      {has && (!map.data ? <Card>{map.isError ? <Failed what="The chapters of the book" onRetry={() => void map.refetch()} /> : <Loading rows={6} label="Loading the chapters of the book" />}</Card> : <>
        <Health book={book} map={map.data} />
        <Segment<View> label="What to show" options={[{ value: 'check', label: `To check (${open})` }, { value: 'parts', label: gaps ? `Chapters (${plural(gaps, 'gap')})` : 'Chapters' }, { value: 'text', label: 'Text' }, { value: 'search', label: 'Try it' }]} value={view} onChange={(v) => go(`/super-admin/books/${id}?show=${v}`, { replace: true })} />
        {view === 'check' ? <BookSort path={path} map={map.data} /> : view === 'parts' ? <BookParts path={path} map={map.data} /> : view === 'text' ? <BookText path={path} /> : <BookSearch path={path} map={map.data} />}
      </>)}
    </Sheet>
  );
}
