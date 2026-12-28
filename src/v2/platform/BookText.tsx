import { useState } from 'react';
import { ScrollText } from 'lucide-react';
import { bookTextBlocks } from '@/lib/book-text-blocks';
import { useApi, useData } from '../data/api';
import { Button, Card, Chip, Head } from '../kit/basics';
import { SearchBox, Segment } from '../kit/Field';
import { MathText } from '../kit/MathText';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { plural, typedWords } from '../lib/text';
import { pages, pieceName, type Piece } from './book-rules';

const EACH = 20;
function WholeText({ path, close }: { path: string; close: () => void }) {
  const { data, isError, refetch } = useData<{ preview: string; truncated: boolean }>(`${path}/text`), [shown, setShown] = useState(150), blocks = data ? bookTextBlocks(data.preview) : [];
  return (
    <Window open side onOpenChange={close} title="The text as it was read" note={data?.truncated ? 'Only the start of the book stands here.' : undefined} footer={<Button onClick={close}>Close</Button>}>
      {!data ? (isError ? <Failed what="The text" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the text" />) : !blocks.length ? <Empty title="No text" text="The app found no text in this file." /> : <div className="read-text">
        {blocks.slice(0, shown).map((b, i) => (b.kind === 'line' ? <MathText key={i} text={b.text} /> : <div key={i} className="table-scroll" tabIndex={0} role="group" aria-label="Table"><table><thead><tr>{b.header.map((c, k) => <th key={k}><MathText text={c} /></th>)}</tr></thead><tbody>{b.rows.map((r, k) => <tr key={k}>{r.map((c, n) => <td key={n}><MathText text={c} /></td>)}</tr>)}</tbody></table></div>))}
        {blocks.length > shown && <Button look="plain" onClick={() => setShown(shown + 300)}>Show more</Button>}</div>}
    </Window>
  );
}

/** The book in the pieces the AI gets. */
export function BookText({ path }: { path: string }) {
  const { data, isError, refetch } = useApi<{ data: Piece[]; total: number; quality: { heldBackCount: number; detectedServedCount: number } }>(`${path}/chunks?limit=2000`), [typed, setTyped] = useState(''), [only, setOnly] = useState<'all' | 'odd'>('all'), [shown, setShown] = useState(EACH), [whole, setWhole] = useState(false);
  const odd = data?.data.filter((c) => c.qualityState && c.qualityState !== 'clean') ?? [], words = typedWords(typed), list = (only === 'odd' && odd.length ? odd : data?.data ?? []).filter((c) => words.every((w) => `${c.chunkLabel ?? ''} ${c.chapter} ${c.contentPreview}`.toLowerCase().includes(w)));
  return (
    <Card>
      <Head title="Pieces of text" note="The AI gets the book in small pieces. Here you see how each one starts."><Button look="plain" icon={ScrollText} onClick={() => setWhole(true)}>The whole text</Button></Head>
      {!data ? (isError ? <Failed what="The text" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the text" />) : <>
        <div className="find-line"><SearchBox label="Words or chapter" value={typed} onChange={(t) => { setTyped(t); setShown(EACH); }} />{odd.length > 0 && <Segment label="Which pieces" options={[{ value: 'all', label: `All (${data.total})` }, { value: 'odd', label: `With damage (${odd.length})` }]} value={only} onChange={setOnly} />}</div>
        {list.length ? <ul className="lines-of-text">{list.slice(0, shown).map((c) => <li key={c.chunkIndex}><h3>{pieceName(c)} {c.qualityState === 'held_back' ? <Chip tone="bad">The AI does not use it</Chip> : c.qualityState === 'flagged_served' && <Chip tone="warn">{c.textLost ? 'Text was lost' : 'May be damaged'}</Chip>}</h3><p className="soft">{[`Piece ${c.chunkIndex + 1}`, pages(c.sourcePageStart, c.sourcePageEnd)].filter(Boolean).join(', ')}</p><MathText text={c.contentPreview} /></li>)}</ul> : <Empty picture="paper" title="No piece fits" text="Try another word." />}
        {list.length > shown && <div className="card-actions"><Button look="plain" onClick={() => setShown(shown + EACH * 2)}>Show more</Button><span className="soft">{shown} of {plural(list.length, 'piece')}</span></div>}</>}
      {whole && <WholeText path={path} close={() => setWhole(false)} />}
    </Card>
  );
}
