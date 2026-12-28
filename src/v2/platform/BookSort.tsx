import { useEffect, useState } from 'react';
import { CircleSlash, PencilLine, Sparkles, ThumbsUp, Undo2 } from 'lucide-react';
import { cleanCurriculumLabel as clean, NOTATION_HIT_LABEL } from '@/lib/book-curriculum-status';
import { useData } from '../data/api';
import { Button, Card, Chip, Head } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox, TextArea } from '../kit/Field';
import { MathText } from '../kit/MathText';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { plural, typedWords } from '../lib/text';
import { damaged, pages, placeBody, placeOf, places, sectionName, toCheck, type MapAnswer, type Section } from './book-rules';
import { BOOKS } from './Books';
import { useSave } from '../data/save';

type Change = { key: string; body: { aiSubtopicId?: string; aiTopicKey?: string; reject?: true; clear?: true; formulaOk?: true; editedText?: string } };
/** Every decision about a section goes to the same place. Some of them make the app sort the whole book again. */
export function useSection(path: string) {
  const save = useSave<Change['body'] & { key: string }, { data: { reindexScheduled?: boolean } }>('PATCH', ({ key }) => `${path}/curriculum-mapping/sections/${encodeURIComponent(key)}`, [BOOKS]);
  return { busy: save.busy, run: ({ key, body }: Change, said: string, then?: () => void) => save.run({ ...body, key }, said, then) };
}
const STATE: Record<string, [string, 'ok' | 'warn' | 'bad' | 'info']> = { auto_mapped: ['Sorted', 'ok'], reviewed: ['Sorted by hand', 'ok'], needs_review: ['Not sure', 'warn'], unmapped: ['No place', 'bad'], rejected: ['Left out', 'info'] };

function TextWindow({ path, section, close }: { path: string; section: Section; close: () => void }) {
  const at = `${path}/curriculum-mapping/sections/${encodeURIComponent(section.sectionKey)}`, { data, isError, refetch } = useData<{ text: string; edited: boolean; sharedChunks: boolean }>(`${at}/text`, { staleTime: Infinity, gcTime: 0 }), [text, setText] = useState(''), change = useSection(path), fix = useSave<{ text: string }, { data: { text: string } }>('POST', `${at}/ai-fix`, []);
  useEffect(() => { if (data) setText(data.text); }, [data]);
  const send = (editedText: string, said: string) => change.run({ key: section.sectionKey, body: { editedText } }, said, close);
  return (
    <Window open side onOpenChange={close} title={sectionName(section)} note="The AI uses your text in place of the text of the PDF, also when the book is read again." footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={change.busy} disabled={!text.trim() || text === data?.text} onClick={() => send(text, 'Your text is saved. The app sorts the book again.')}>Save</Button></>}>
      {!data ? (isError ? <Failed what="The text" onRetry={() => void refetch()} /> : <Loading rows={5} label="Loading the text" />) : <div className="part">
        <TextArea label="Text" rows={14} maxLength={50000} value={text} help="Write formulas like x^2, √2 or a/b." onChange={(e) => setText(e.target.value)} />
        {data.sharedChunks && <p className="soft">Some of this text belongs to the section next to it. Take out what is not part of this one.</p>}
        <div className="two"><Button look="plain" small icon={Sparkles} busy={fix.busy} disabled={!text.trim() || text.length > 20000} onClick={() => fix.run({ text }, 'Read the text before you save it', (r) => setText(r.data.text))}>Let the AI repair the formulas</Button>{data.edited && <Button look="quiet" small icon={Undo2} busy={change.busy} onClick={() => send('', 'The text of the PDF is back. The app sorts the book again.')}>Use the text of the PDF again</Button>}</div>
        <p className="soft">{text.length > 20000 ? 'The AI can repair up to 20,000 letters at a time.' : 'A repair costs a little each time.'}</p>
      </div>}
    </Window>
  );
}

function Formulas({ path, map }: { path: string; map: MapAnswer }) {
  const [edit, setEdit] = useState<Section | null>(null), change = useSection(path), list = damaged(map), held = map.mapping.formulaHeldBackChunks ?? 0;
  if (!list.length) return null;
  return (
    <Card>
      <Head title="Damaged formulas" note={`Signs like √ or powers were lost when the PDF was read.${held ? ` The AI does not use ${plural(held, 'piece')} of text until you decide.` : ''} Reading the book again often repairs them.`} />
      <ul className="lines-of-text">{list.map((m) => { const s = map.sections.find((x) => x.sectionKey === m.sectionKey); return (
        <li key={m.sectionKey}><h3>{clean(m.title) || 'No heading'}</h3>{m.snippet && <p className="quote">{m.snippet}</p>}<p className="soft">{m.hits && 'Found: '}{Object.keys(m.hits ?? {}).map((k) => NOTATION_HIT_LABEL[k] ?? k.replace(/_/g, ' ')).join(', ')}</p>
          {s && <div className="two"><Button look="plain" small icon={ThumbsUp} busy={change.busy} onClick={() => change.run({ key: s.sectionKey, body: { formulaOk: true } }, 'The AI uses this text again')}>The formulas are right</Button><Button look="plain" small icon={PencilLine} onClick={() => setEdit(s)}>Correct the text</Button><Button look="quiet" small icon={CircleSlash} busy={change.busy} onClick={() => change.run({ key: s.sectionKey, body: { reject: true } }, 'The AI will not use this text')}>Leave it out</Button></div>}</li>); })}</ul>
      {edit && <TextWindow path={path} section={edit} close={() => setEdit(null)} />}
    </Card>
  );
}

/** What waits for a person: text without a sure place, and damaged formulas. */
export function BookSort({ path, map }: { path: string; map: MapAnswer }) {
  const [all, setAll] = useState(false), [typed, setTyped] = useState(''), change = useSection(path), every = map.sections.filter((s) => s.level > 0), waiting = toCheck(map.sections), options = places(map.curriculum), words = typedWords(typed);
  const list = (all ? every : waiting).filter((s) => words.every((w) => `${sectionName(s)} ${s.chapterTitle ?? ''}`.toLowerCase().includes(w)));
  return <>
    <Formulas path={path} map={map} />
    <Card>
      <Head title={all ? 'All sections of the book' : 'Text without a sure place'} swap={String(all)} note="Choose the chapter or the part where the text belongs. The AI then uses it there.">{every.length > 0 && <Button look="plain" onClick={() => setAll(!all)}>{all ? 'Only what waits' : `Show all ${every.length}`}</Button>}</Head>
      {all && <div className="find-line"><SearchBox label="Find a section" value={typed} onChange={setTyped} /></div>}
      <DataTable<Section> label="Sections" rows={list} rowKey={(s) => s.sectionKey} empty={<Empty picture="trophy" title={all ? 'No section fits' : 'Nothing waits for you'} text={all ? 'Try another word.' : 'All text of the book has its place.'} />} columns={[
        { key: 'name', head: 'Section', sort: sectionName, cell: (s) => <span className="person"><span><b>{sectionName(s)}</b><small>{[s.chapterTitle && clean(s.chapterTitle) !== clean(s.title) && clean(s.chapterTitle), pages(s.pageStart, s.pageEnd), plural(s.wordCount ?? 0, 'word'), s.kind === 'exercise' && 'exercises'].filter(Boolean).join(', ')}</small>{s.preview && <small className="start"><MathText text={s.preview.slice(0, 160)} /></small>}</span></span> },
        { key: 'state', head: 'State', sort: (s) => s.mappingStatus, cell: (s) => { const [text, tone] = STATE[s.mappingStatus ?? ''] ?? STATE.unmapped; return <Chip tone={tone}>{text}</Chip>; } },
        { key: 'place', head: 'Belongs to', cell: (s) => <div className="place-pick"><Select hideLabel label={`Place of ${sectionName(s)}`} placeholder="Choose a place" options={options} value={placeOf(s)} disabled={change.busy} onChange={(v) => change.run({ key: s.sectionKey, body: placeBody(v) }, 'The section has its place')} /></div> },
        { key: 'do', head: '', cell: (s) => (s.mappingMethod === 'manual' ? <Button look="quiet" small icon={Undo2} aria-label={`Undo for ${sectionName(s)}`} busy={change.busy} onClick={() => change.run({ key: s.sectionKey, body: { clear: true } }, 'The app decides again. It sorts the book once more.')}>Undo</Button> : <Button look="quiet" small icon={CircleSlash} aria-label={`Leave out ${sectionName(s)}`} busy={change.busy} onClick={() => change.run({ key: s.sectionKey, body: { reject: true } }, 'The AI will not use this text')}>Leave out</Button>) },
      ]} />
    </Card>
  </>;
}
