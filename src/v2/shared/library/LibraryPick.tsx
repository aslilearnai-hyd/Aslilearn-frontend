import { Card } from '../../kit/basics';
import { SearchBox } from '../../kit/Field';
import { Select } from '../../kit/Select';
import { TYPES, type Content } from '../lesson';
import '../learn.css';
import { useAddress } from '../address';
import { classesIn, classOf } from './library';

/** Words, class and kind of a lesson. Class and kind stand in the address, so Back from a lesson finds them again. */
export function useLibraryPick(all: Content[]) {
  const { q, set } = useAddress(), classes = classesIn(all), types = TYPES.filter((t) => all.some((c) => c.type === t.type));
  const cls = classes.find((c) => c === q.get('class')) ?? '', type = types.find((t) => t.type === q.get('type'))?.type ?? '';
  return { cls, type, classes, types, set, list: all.filter((c) => (!cls || classOf(c) === cls) && (!type || c.type === type)) };
}

export const LibraryPick = ({ pick: p, text, onText }: { pick: ReturnType<typeof useLibraryPick>; text: string; onText: (v: string) => void }) => (
  <Card className="filters">
    <SearchBox label="Chapter, topic or title" value={text} onChange={onText} />
    {p.classes.length > 1 && <Select label="Class" value={p.cls} onChange={(v) => p.set('class', v)}
      options={[{ value: '', label: 'All classes' }, ...p.classes.map((c) => ({ value: c, label: `Class ${c}` }))]} />}
    {p.types.length > 1 && <Select label="Type" value={p.type} onChange={(v) => p.set('type', v)}
      options={[{ value: '', label: 'All types' }, ...p.types.map((t) => ({ value: t.type, label: t.many }))]} />}
  </Card>
);
