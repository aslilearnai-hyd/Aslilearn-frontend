import { useState } from 'react';
import { Image, Link2, Undo2 } from 'lucide-react';
import { cleanCurriculumLabel as clean } from '@/lib/book-curriculum-status';
import { useData } from '../data/api';
import { Button, Card, Chip, Head } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Segment } from '../kit/Field';
import { MathText } from '../kit/MathText';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { fileUrl } from '../shared/files';
import { chapterName, linesOf, pages, sectionName, type Line, type MapAnswer } from './book-rules';
import { useSection } from './BookSort';
import { BOOKS } from './Books';
import { useSave } from '../data/save';

const figures = (a: Record<string, number>) => Object.entries(a).map(([kind, n]) => plural(n, kind.replace(/_/g, ' '))).join(', ');
type Figure = { assetId: string; type?: string; page?: number | null; caption?: string; description?: string; semanticText?: string; imageUrl?: string };
function Figures({ path, line, close }: { path: string; line: Line; close: () => void }) {
  const { data, isError, refetch } = useData<Figure[]>(`${path}/assets?aiSubtopicId=${encodeURIComponent(line.id)}`);
  return <Window open side onOpenChange={close} title={`Pictures and tables: ${line.name}`} footer={<Button onClick={close}>Close</Button>}>{!data ? (isError ? <Failed what="The pictures" onRetry={() => void refetch()} /> : <Loading rows={4} label="Loading the pictures" />) : !data.length ? <Empty title="No pictures" text="This part of the book has no pictures or tables." /> : <ul className="lines-of-text">{data.map((f) => { const text = f.description || f.semanticText; return <li key={f.assetId}><p className="soft">{[(f.type ?? '').replace(/_/g, ' '), pages(f.page)].filter(Boolean).join(', ')}</p>{f.imageUrl && <img src={fileUrl(f.imageUrl)} alt={f.caption || 'Picture from the book'} loading="lazy" />}{f.caption && <p><b>{f.caption}</b></p>}{text && <MathText text={text} />}</li>; })}</ul>}</Window>;
}

/** A part without text: the section of the book that teaches it. Those of the same chapter stand first. */
function FindText({ path, line, map, close }: { path: string; line: Line; map: MapAnswer; close: () => void }) {
  const [key, setKey] = useState(''), change = useSection(path), mine = (k?: string) => k === line.chapter.aiTopicKey;
  const options = map.sections.filter((s) => s.level > 0 && s.kind !== 'exercise').map((s) => ({ value: s.sectionKey, label: sectionName(s), group: mine(s.aiTopicKey) ? 'This chapter' : 'The rest of the book', note: [clean(s.chapterTitle), pages(s.pageStart, s.pageEnd), s.aiSubtopicName && `now under ${clean(s.aiSubtopicName)}`].filter(Boolean).join(', ') })).sort((a, b) => Number(b.group === 'This chapter') - Number(a.group === 'This chapter'));
  return <Window open onOpenChange={close} title={line.name} note="Which section of the book teaches this? The AI then uses its text here." footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={change.busy} disabled={!key} onClick={() => change.run({ key, body: { aiSubtopicId: line.id } }, `${line.name} has its text`, close)}>Save</Button></>}><Select label="Section of the book" options={options} value={key} onChange={setKey} /></Window>;
}

/** The chapters of the app, and how much text of this book each part has. */
export function BookParts({ path, map }: { path: string; map: MapAnswer }) {
  const [only, setOnly] = useState<'all' | 'gap'>('all'), [open, setOpen] = useState<{ line: Line; what: 'text' | 'figures' } | null>(null), lines = linesOf(map), gaps = lines.filter((l) => l.state === 'gap'), hidden = map.curriculum.length - new Set(lines.map((l) => l.chapter.aiTopicKey)).size;
  const absent = useSave<{ id: string; status: 'not_covered_by_source' | null }>('PATCH', ({ id }) => `${path}/curriculum-mapping/subtopics/${encodeURIComponent(id)}`, [BOOKS]);
  return (
    <Card>
      <Head title="Chapters and their text" note={`The AI cannot write about a part without text.${hidden > 0 ? ` ${plural(hidden, 'chapter')} of this class ${hidden === 1 ? 'is' : 'are'} not in this book.` : ''}`}>{gaps.length > 0 && <Segment label="Which parts" options={[{ value: 'all', label: `All (${lines.length})` }, { value: 'gap', label: `Without text (${gaps.length})` }]} value={only} onChange={setOnly} />}</Head>
      <DataTable<Line> label="Parts" step={40} rows={only === 'gap' && gaps.length ? gaps : lines} rowKey={(l) => l.id} empty={<Empty picture="books" title="No chapters yet" text="The app has no chapters for this board, class and subject. Add them under Chapters." />} columns={[
        { key: 'name', head: 'Part', cell: (l) => <span className="person"><span><b>{l.name}</b><small>{chapterName(l.chapter)}</small></span></span> },
        { key: 'count', head: 'Pieces of text', sort: (l) => l.count, cell: (l) => l.count || '–' },
        { key: 'state', head: 'State', sort: (l) => l.state, cell: (l) => <Chip tone={l.state === 'full' ? 'ok' : l.state === 'gap' ? 'warn' : 'info'}>{l.state === 'full' ? 'Has text' : l.state === 'gap' ? 'No text' : 'Not in this book'}</Chip> },
        { key: 'do', head: '', cell: (l) => (!l.part ? null : l.state === 'full' ? (Object.keys(l.part.assets).length ? <Button look="plain" small icon={Image} onClick={() => setOpen({ line: l, what: 'figures' })}>{figures(l.part.assets)}</Button> : null) : <span className="two"><Button look="plain" small icon={Link2} aria-label={`Find the text of ${l.name}`} onClick={() => setOpen({ line: l, what: 'text' })}>Find its text</Button>{l.state === 'gap' ? <Button look="quiet" small aria-label={`${l.name} is not in this book`} busy={absent.busy} onClick={() => absent.run({ id: l.id, status: 'not_covered_by_source' }, 'Marked: not in this book')}>Not in this book</Button> : l.byHand && <Button look="quiet" small icon={Undo2} aria-label={`Undo for ${l.name}`} busy={absent.busy} onClick={() => absent.run({ id: l.id, status: null }, 'Undone. The app looks for its text at the next sorting.')}>Undo</Button>}</span>) },
      ]} />
      {open && (open.what === 'text' ? <FindText path={path} line={open.line} map={map} close={() => setOpen(null)} /> : <Figures path={path} line={open.line} close={() => setOpen(null)} />)}
    </Card>
  );
}
