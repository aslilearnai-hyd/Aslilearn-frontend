import { useState } from 'react';
import { Redirect, useSearch } from 'wouter';
import { Sheet } from '../../frame/Frame';
import { Card } from '../../kit/basics';
import { Empty, Failed, Loading } from '../../kit/States';
import { inOrder, lessonNote, lessonTitle, typeLook, type Content } from '../lesson';
import { Player } from '../Player';
import { track } from '../track';
import { LessonGroup } from './LessonRow';
import { classOf, useLesson, useLessonPath, usePortal } from './library';

const PATHS: [string, string] = ['/learning-paths', 'All subjects'], NEXT = 4;

function One({ lesson: now, all, video }: { lesson: Content; all: Content[]; video: boolean }) {
  const { home } = usePortal(), [lesson] = useState(now); // each answer of the server has a new signature in the address: a changed one would start the video again
  const own = inOrder(all.filter((c) => c.subject?._id === lesson.subject?._id && track(c) === track(lesson) && classOf(c) === classOf(lesson)));
  const next = own.slice(own.findIndex((c) => c._id === lesson._id) + 1).slice(0, NEXT), { subject } = lesson;
  const back: [string, string] = video ? ['/edu-ott', 'All videos'] : subject ? [`${home}/subject/${subject._id}${classOf(lesson) && `?class=${classOf(lesson)}`}`, `All of ${subject.name}`] : PATHS;
  return (
    <Sheet title={lessonTitle(lesson)} back={back}
      note={[subject?.name, classOf(lesson) && `Class ${classOf(lesson)}`, typeLook(lesson.type).one, lessonNote(lesson)].filter(Boolean).join(', ')}>
      <Card><Player lesson={lesson} />{lesson.description && <p className="lesson-text">{lesson.description}</p>}</Card>
      {next.length > 0 && <LessonGroup title="Next lessons" lessons={next} />}
    </Sheet>
  );
}

export default function Lesson() {
  const path = useLessonPath(), { giver } = usePortal(), { lesson, failed, retry, ...rest } = useLesson(new URLSearchParams(useSearch()).get('id'));
  if (!lesson) {
    return (
      <Sheet back={PATHS}><Card>
        {failed ? <Failed what="This lesson" onRetry={retry} /> : lesson === undefined ? <Loading rows={4} label="Loading the lesson" />
          : <Empty picture="books" title="This lesson is not there any more" text={`${giver} may have removed it.`} />}
      </Card></Sheet>
    );
  }
  const place = path(lesson);
  return !place.startsWith('/pdf-reader') ? <One key={lesson._id} lesson={lesson} {...rest} /> : <Redirect to={place} replace />;
}
