import { useMemo } from 'react';
import { useLocation, useSearch } from 'wouter';
import { Sheet } from '../frame/Frame';
import { Boxes, Card, Head } from '../kit/basics';
import { SearchBox } from '../kit/Field';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { useLessons, useLibrary } from './data';
import { findLessons, inOrder, TYPES } from '../shared/lesson';
import { useTyped } from '../shared/address';
import { LessonRow } from './LessonRow';

/** Everything of the library in one list. The filters stand in the address, so Back from a lesson finds them again. */
export default function AsliPrep() {
  const { subjects, contents: all, isPending, isError, refetch } = useLibrary();
  const [, go] = useLocation(), query = new URLSearchParams(useSearch());
  const [text, setText] = useTyped(), type = query.get('type') ?? '', subject = query.get('subject') ?? '';
  const set = (name: string, value: string) => { if (value) query.set(name, value); else query.delete(name); go(`/asli-prep-content${query.size ? `?${query}` : ''}`, { replace: true }); };
  const own = subjects.find((s) => s.name === subject), only = useLessons({ subject: own?._id, type, on: Boolean(own || type) }); // the long list may be cut
  const found = useMemo(() => inOrder(findLessons(only.contents ?? all, { text, type, subject: own ? '' : subject })), [only.contents, all, text, type, subject, own]);
  if (isPending || isError) return <Sheet><Card>{isError ? <Failed what="The library" onRetry={refetch} /> : <Loading rows={6} label="Loading the library" />}</Card></Sheet>;
  if (!all.length) return <Sheet><Card><Empty picture="books" title="The library is empty" text="Your school adds books, videos and notes here." /></Card></Sheet>;
  return (
    <Sheet>
      <Card className="filters">
        <Select label="Subject" options={[{ value: '', label: 'All subjects' }, ...subjects.map((s) => ({ value: s.name, label: s.name }))]} value={subject} onChange={(v) => set('subject', v)} />
        <Select label="Type" options={[{ value: '', label: 'All types' }, ...TYPES.filter((t) => all.some((c) => c.type === t.type)).map((t) => ({ value: t.type, label: t.many }))]} value={type} onChange={(v) => set('type', v)} />
        <SearchBox label="Chapter, topic or title" value={text} onChange={setText} />
      </Card>
      <Card>
        <Head title={plural(found.length, 'item')} />{only.failed && <Failed what="The whole list" onRetry={only.retry} />}
        {found.length ? <Boxes key={`${type}${subject}${text}`} first={24}>{found.map((l) => <LessonRow key={l._id} lesson={l} where />)}</Boxes> : <Empty picture="books" title="Nothing found" text="Try another subject or type, or a shorter word." />}
      </Card>
    </Sheet>
  );
}
