import { Sheet } from '../../frame/Frame';
import { Card, Head, Tiles } from '../../kit/basics';
import { Empty, Failed, Loading } from '../../kit/States';
import { SubjectTile } from '../../kit/SubjectTile';
import { findLessons, inOrder, lessonsBySubject } from '../lesson';
import { useTyped } from '../address';
import { LessonGroup } from './LessonRow';
import { useLibrary, usePortal } from './library';
import { LibraryPick, useLibraryPick } from './LibraryPick';

/** Books, videos and notes of the own subjects: by subject, or found by words, class and kind. */
export default function LearningPaths() {
  const { home, giver, none } = usePortal(), { subjects, contents, failed, retry } = useLibrary(), [text, setText] = useTyped(), pick = useLibraryPick(contents ?? []);
  if (!subjects || !contents) {
    return <Sheet><Card>{failed ? <Failed what="The library" onRetry={retry} /> : <Loading rows={6} label="Loading the library" />}</Card></Sheet>;
  }
  if (!subjects.length || !contents.length) {
    return <Sheet><Card><Empty picture="books" title={subjects.length ? 'The library is empty' : 'No subjects yet'}
      text={subjects.length ? `${giver} adds books, videos and notes here.`
        : none} />
    </Card></Sheet>;
  }
  const looking = Boolean(text.trim() || pick.type), found = looking ? inOrder(findLessons(pick.list, { text })) : [];
  const lessons = lessonsBySubject(subjects, pick.list), full = subjects.filter((s) => lessons.get(s._id)!.length),
    empty = subjects.filter((s) => !full.includes(s));
  return (
    <Sheet note="Books, videos and notes of your subjects.">
      <LibraryPick pick={pick} text={text} onText={setText} />
      {looking ? (found.length ? <LessonGroup key={`${pick.cls}${pick.type}${text}`} title="Found" lessons={found} where first={24} />
        : <Card><Empty picture="books" title="Nothing found" text="Try another class or type, or a shorter word." /></Card>) : (
        <section aria-labelledby="subjects">
          <Head id="subjects" title="Subjects" note={empty.length ? `Nothing yet in ${empty.map((s) => s.name).join(', ')}.` : undefined} />
          <Tiles className="subjects">{full.map((s) => (
            <SubjectTile key={s._id} name={s.name} href={`${home}/subject/${s._id}${pick.cls && `?class=${pick.cls}`}`} lessons={lessons.get(s._id)!.length} />
          ))}</Tiles>
        </section>
      )}
    </Sheet>
  );
}
