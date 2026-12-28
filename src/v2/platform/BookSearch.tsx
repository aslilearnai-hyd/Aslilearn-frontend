import { useState } from 'react';
import { Search } from 'lucide-react';
import { cleanCurriculumLabel as clean } from '@/lib/book-curriculum-status';
import { Button, Card, Chip, Head } from '../kit/basics';
import { MathText } from '../kit/MathText';
import { Select } from '../kit/Select';
import { plural } from '../lib/text';
import { chapterName, pages, partName, type MapAnswer } from './book-rules';
import { useSend } from '../data/api';

type Found = { passed: boolean; mismatchCount?: number; route?: { mode?: string }; chunks: { chunkId: string; aiSubtopicName?: string; pages?: (number | null)[]; preview?: string }[] };
const verdict = (f: Found) => (f.passed ? `${plural(f.chunks.length, 'piece')} of text, all from the right place.` : f.route?.mode && f.route.mode !== 'strict' ? 'The AI cannot write about this from the book: there is no sorted text for it.' : !f.chunks.length ? 'There is no text for this. The AI would stop and say so.' : `${plural(f.mismatchCount ?? 0, 'piece')} of text came from another place.`);

/** What the AI would get for a chapter. Free: nothing is written. */
export function BookSearch({ path, map }: { path: string; map: MapAnswer }) {
  const [topic, setTopic] = useState(''), [part, setPart] = useState(''), chapter = map.curriculum.find((c) => c.aiTopicKey === topic), look = useSend<object, { data: Found }>('POST', `${path}/curriculum-mapping/test-retrieval`), found = look.data?.data;
  return (
    <Card>
      <Head title="What does the AI find?" note="Choose a chapter and see which text the AI would write from. This is free." />
      <div className="form-line"><Select label="Chapter" options={map.curriculum.map((c) => ({ value: c.aiTopicKey, label: chapterName(c) }))} value={topic} onChange={(v) => { setTopic(v); setPart(''); look.reset(); }} /><Select label="Part of the chapter" disabled={!chapter} options={[{ value: '', label: 'Whole chapter' }, ...(chapter?.subtopics ?? []).map((p) => ({ value: p.aiSubtopicId, label: partName(p) }))]} value={part} onChange={(v) => { setPart(v); look.reset(); }} /><Button icon={Search} disabled={!chapter} busy={look.isPending} onClick={() => look.mutate({ topicName: chapter!.topicName, subtopicName: chapter!.subtopics.find((p) => p.aiSubtopicId === part)?.name ?? '' })}>Look</Button></div>
      <div role="status">{look.isError && <p className="problem">{look.error.message}</p>}{found && <p className="two found"><Chip tone={found.passed ? 'ok' : 'warn'}>{found.passed ? 'Good' : 'Look here'}</Chip> {verdict(found)}</p>}</div>
      {found && found.chunks.length > 0 && <ul className="lines-of-text">{found.chunks.map((c) => <li key={c.chunkId}><h3>{clean(c.aiSubtopicName) || 'Whole chapter'}</h3>{c.pages?.[0] != null && <p className="soft">{pages(...(c.pages as [number, number]))}</p>}<MathText text={c.preview ?? ''} /></li>)}</ul>}
    </Card>
  );
}
