import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, Redirect, useSearch } from 'wouter';
import { useUser } from '../data/session';
import { Sheet } from '../frame/Frame';
import { Boxes, buttonClass, Card, Head } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { useFinished, useLesson, useSubjects } from './data';
import { findLessons, isLesson, lessonNote, lessonTitle, subjectOf, typeLook, type Content } from '../shared/lesson';
import { Player } from '../shared/Player';
import { rememberStop } from '../shared/resume';
import { track } from '../shared/track';
import { lessonPath, nextLessons } from './learn';
import { DoneButton, LessonRow } from './LessonRow';

function One({ lesson: now, all }: { lesson: Content; all: Content[] }) {
  const [lesson] = useState(now); // each answer of the server has a new signature in the address: a changed one would start the video again
  const user = useUser(), { subjects } = useSubjects(), { finished } = useFinished();
  useEffect(() => rememberStop(user._id, { id: lesson._id, subject: lesson.subject?._id }), [user._id, lesson]);
  const name = lesson.subject?.name ?? '', own = track(lesson), subject = subjectOf(name, subjects);
  const siblings = useMemo(() => findLessons(all.filter((c) => isLesson(c) && track(c) === own), { subject: name }), [all, own, name]);
  const next = nextLessons(siblings, finished.done, lesson._id).slice(0, 3);
  const list = own && lesson.type === 'Video' ? { href: '/edu-ott', text: 'All videos' } : subject ? { href: `/subject/${subject._id}`, text: `All of ${subject.name}` } : { href: '/learning-paths', text: 'All subjects' };
  return (
    <Sheet title={lessonTitle(lesson)} note={[lesson.subject?.name, typeLook(lesson.type).one, lessonNote(lesson)].filter(Boolean).join(', ')} actions={<>{isLesson(lesson) && <DoneButton lesson={lesson} />}<Link href={list.href} className={buttonClass('plain')}><ArrowLeft aria-hidden="true" />{list.text}</Link></>}>
      <Card><Player lesson={lesson} />{lesson.description && <p className="lesson-text">{lesson.description}</p>}</Card>
      {next.length > 0 && <Card><Head title="Next lessons" /><Boxes>{next.map((l) => <LessonRow key={l._id} lesson={l} />)}</Boxes></Card>}
    </Sheet>
  );
}

export default function Lesson() {
  const query = new URLSearchParams(useSearch()), { lesson, all, failed, retry } = useLesson(query.get('id'), query.get('subject') ?? '');
  if (failed) return <Sheet><Card><Failed what="This lesson" onRetry={retry} /></Card></Sheet>;
  if (lesson === undefined) return <Sheet><Card><Loading rows={4} label="Loading the lesson" /></Card></Sheet>;
  if (!lesson) return <Sheet><Card><Empty picture="books" title="This lesson is not there any more" text="Your school may have removed it."><Link href="/learning-paths" className={buttonClass('plain')}>All subjects</Link></Empty></Card></Sheet>;
  const place = lessonPath(lesson);
  return place.startsWith('/student/lesson') ? <One key={lesson._id} lesson={lesson} all={all} /> : <Redirect to={place} replace />;
}
