import { ArrowLeft } from 'lucide-react';
import { Link, Redirect, useParams, useSearch } from 'wouter';
import { Sheet } from '../frame/Frame';
import { Boxes, buttonClass, Card, Head, Meter, Tabs } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { useFinished, useLessons, useOttCount, useSubjects } from './data';
import { Doors } from '../shared/Doors';
import { isLesson, typeGroups, TYPES } from '../shared/lesson';
import { track } from '../shared/track';
import { forTopic, lessonPath, nextLessons } from './learn';
import { LessonGroup, LessonRow } from './LessonRow';

const Back = () => <Link href="/learning-paths" className={buttonClass('plain')}><ArrowLeft aria-hidden="true" />All subjects</Link>;

export default function Subject() {
  const { id } = useParams<{ id: string }>(), query = new URLSearchParams(useSearch());
  const type = query.get('type') ?? '', focus = query.get('focus') ?? '', item = query.get('item');
  const list = useSubjects(), { finished, ready, failed, retry } = useFinished();
  const subject = list.subjects.find((s) => s._id === id || s.mergedSubjectIds?.includes(id));
  const { contents: all, ...own } = useLessons({ subject: subject?._id, on: Boolean(subject) }), videos = useOttCount(subject?._id ?? '');

  if (list.failed || own.failed) return <Sheet><Card><Failed what="This subject" onRetry={() => { list.retry(); if (subject) own.retry(); }} /></Card></Sheet>;
  if (!list.ready || (subject && !all)) return <Sheet><Card><Loading rows={6} label="Loading this subject" /></Card></Sheet>;
  if (!subject || !all) return <Sheet actions={<Back />}><Card><Empty picture="books" title="This subject is not in your list" text="Your school may have changed the subjects of your class." /></Card></Sheet>;
  const wanted = item && all.find((c) => c._id === item);
  if (wanted) return <Redirect to={lessonPath(wanted)} replace />;

  const lessons = all.filter(isLesson), done = lessons.filter((l) => finished.done.has(l._id)).length;
  const next = nextLessons(lessons, finished.done)[0], about = forTopic(lessons, focus);
  const types = TYPES.filter((t) => all.some((c) => c.type === t.type)), chosen = types.some((t) => t.type === type) ? type : '';
  const here = `/subject/${subject._id}`;
  return (
    <Sheet title={subject.name} note={ready && lessons.length ? `${done} of ${plural(lessons.length, 'lesson')} done` : undefined} actions={<Back />}>
      {focus && (about.length ? <LessonGroup title={`About ${focus}`} lessons={about} /> : <Card><p>There is no lesson about <b>{focus}</b> yet. These are all lessons of {subject.name}.</p></Card>)}
      {!all.length && <Card><Empty picture="books" title="No lessons yet" text="Your school adds books, videos and notes here." /></Card>}
      {failed && <Card><Failed what="What you have finished" onRetry={retry} /></Card>}
      {ready && lessons.length > 0 && (
        <Card>
          <Head title={next ? (done ? 'Next lesson' : 'Start here') : 'All lessons are done'} note={next ? undefined : 'Well done. You can open every lesson again.'} />
          {next && <Boxes><LessonRow lesson={next} /></Boxes>}
          <div className="subject-meter"><Meter value={(done / lessons.length) * 100} label={`Lessons done in ${subject.name}`} tone={next ? 'info' : 'ok'} /></div>
        </Card>
      )}
      {videos > 0 && <Doors to={[{ href: '/edu-ott', picture: 'screen', title: `${plural(videos, 'video')} in EduOTT`, text: `Videos of ${subject.name} have their own page` }]} />}
      {types.length > 1 && <Tabs label={`Kinds of lessons in ${subject.name}`} items={[{ href: here, text: 'All', here: !chosen }, ...types.map((t) => ({ href: `${here}?type=${t.type}`, text: t.many, here: t.type === chosen }))]} />}
      {(all.length > 1 || !ready || !next) && typeGroups(all.filter((c) => !chosen || c.type === chosen), track).map((g) => <LessonGroup key={g.title} {...g} first={chosen ? 24 : 8} />)}
    </Sheet>
  );
}
