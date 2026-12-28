import type { ReactNode } from 'react';
import { Boxes, Card, Chip, Head, Row } from '../kit/basics';
import { Thing } from '../kit/Thing';
import { lessonNote, lessonTitle, typeLook, type Content } from './lesson';
import { subjectAndTrack, track } from './track';

/** One library item. `where`: also name its subject, for lists over all subjects. `cls`: its class, for people with more than one. */
export function LibraryRow({ lesson, href, where, cls, note, action }: { lesson: Content; href: string; where?: boolean; cls?: string; note?: string; action?: ReactNode }) {
  const look = typeLook(lesson.type);
  return (
    <Row href={href} lead={<Thing name={look.picture} />} title={lessonTitle(lesson)} action={action}
      note={note ?? [(where || track(lesson)) && look.one, where && subjectAndTrack(lesson), cls && `Class ${cls}`, lessonNote(lesson)].filter(Boolean).join(', ')} />
  );
}

export const LibraryGroup = ({ title, lessons, first, row }: { title: string; lessons: Content[]; first?: number; row: (l: Content) => ReactNode }) => (
  <Card><Head title={title}><Chip>{lessons.length}</Chip></Head><Boxes first={first}>{lessons.map(row)}</Boxes></Card>
);
