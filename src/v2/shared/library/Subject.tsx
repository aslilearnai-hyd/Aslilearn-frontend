import { useParams } from 'wouter';
import { Sheet } from '../../frame/Frame';
import { Card } from '../../kit/basics';
import { Empty, Failed, Loading } from '../../kit/States';
import { plural } from '../../lib/text';
import { Doors } from '../Doors';
import { findLessons, lessonsBySubject, typeGroups } from '../lesson';
import { track } from '../track';
import { useTyped } from '../address';
import { LessonGroup } from './LessonRow';
import { useEduOtt, useLibrary, usePortal } from './library';
import { LibraryPick, useLibraryPick } from './LibraryPick';

const BACK: [string, string] = ['/learning-paths', 'All subjects'];
export default function Subject() {
  const { id } = useParams<{ id: string }>(), { subjects, contents, failed, retry } = useLibrary(), { giver } = usePortal(), ott = useEduOtt(), [text, setText] = useTyped();
  const subject = subjects?.find((s) => s._id === id || s.mergedSubjectIds?.includes(id));
  const own = subject && contents ? lessonsBySubject(subjects!, contents).get(subject._id)! : [], pick = useLibraryPick(own);
  if (!subjects || !contents || !subject) {
    return (
      <Sheet title="Subject" back={BACK}><Card>
        {failed ? <Failed what="This subject" onRetry={retry} /> : !subjects || !contents ? <Loading rows={6} label="Loading this subject" />
          : <Empty picture="books" title="This is not one of your subjects" text={`${giver} may have changed them.`} />}
      </Card></Sheet>
    );
  }
  const found = findLessons(pick.list, { text }), few = Boolean(text.trim() || pick.type);
  const videos = ott.contents?.filter((c) => subject.mergedSubjectIds?.includes(c.subject?._id ?? '')).length ?? 0;
  return (
    <Sheet title={subject.name} note={own.length ? plural(own.length, 'lesson') : undefined} back={BACK}>
      {own.length > 0 && <LibraryPick pick={pick} text={text} onText={setText} />}
      {videos > 0 && <Doors to={[{
        href: '/edu-ott', picture: 'screen', title: `${plural(videos, 'video')} in EduOTT`, text: `Videos of ${subject.name} have their own page`,
      }]} />}
      {typeGroups(found, track).map((g) => <LessonGroup key={`${g.title}${pick.cls}${text}`} {...g} first={few ? 24 : 8} />)}
      {!found.length && <Card>{own.length ? <Empty picture="books" title="Nothing found" text="Try another class or type, or a shorter word." />
        : <Empty picture="books" title="No lessons yet" text={`${giver} adds books, videos and notes here.`} />}</Card>}
    </Sheet>
  );
}
