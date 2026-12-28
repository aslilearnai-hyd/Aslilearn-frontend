import { useMemo } from 'react';
import { Sheet } from '../frame/Frame';
import { Card, Head, Tiles } from '../kit/basics';
import { SearchBox } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectTile } from '../kit/SubjectTile';
import { plural } from '../lib/text';
import { useFinished, useLibrary } from './data';
import { findLessons, lessonsBySubject, TYPES } from '../shared/lesson';
import { Doors } from '../shared/Doors';
import { useTyped } from '../shared/address';
import { Continue, LessonGroup } from './LessonRow';

export default function LearningPaths() {
  const { subjects, contents, isPending, isError, refetch } = useLibrary();
  const { finished, ready } = useFinished();
  const lessons = useMemo(() => lessonsBySubject(subjects, contents), [subjects, contents]);
  const [text, setText] = useTyped();
  const found = useMemo(() => (text.trim() ? findLessons(contents, { text }) : []), [contents, text]);
  if (isPending || isError) return <Sheet><Card>{isError ? <Failed what="Your subjects" onRetry={refetch} /> : <Loading rows={6} label="Loading your subjects" />}</Card></Sheet>;
  if (!subjects.length) return <Sheet><Card><Empty picture="books" title="No subjects yet" text="Your school adds the subjects of your class. They show here as soon as that is done." /></Card></Sheet>;

  const empty = subjects.filter((s) => !lessons.get(s._id)!.length), shown = empty.length < subjects.length ? subjects.filter((s) => !empty.includes(s)) : subjects;
  const types = TYPES.map((t) => ({ ...t, count: contents.filter((c) => c.type === t.type).length })).filter((t) => t.count && t.type !== 'Homework');
  return (
    <Sheet>
      <SearchBox label="Search a chapter, topic or book" value={text} onChange={setText} />
      {text.trim() ? (found.length ? <LessonGroup title="Found" lessons={found} where first={12} /> : <Card><Empty picture="books" title="Nothing found" text="Try a shorter word, or the name of the chapter." /></Card>) : <>
        <Continue />
        <section aria-labelledby="subjects">
          <Head id="subjects" title="Your subjects" note={empty.length && shown !== subjects ? `No lessons yet in ${empty.map((s) => s.name).join(', ')}.` : undefined} />
          <Tiles className="subjects">{shown.map((s) => <SubjectTile key={s._id} name={s.name} href={`/subject/${s._id}`} lessons={lessons.get(s._id)!.length} done={ready ? lessons.get(s._id)!.filter((c) => finished.done.has(c._id)).length : undefined} />)}</Tiles>
        </section>
        {types.length > 0 && (
          <section aria-labelledby="library">
            <Head id="library" title="All books, videos and notes" />
            <Doors to={types.map((t) => ({ href: `/asli-prep-content?type=${t.type}`, picture: t.picture, title: t.many, text: plural(t.count, 'item') }))} />
          </section>
        )}
      </>}
    </Sheet>
  );
}
