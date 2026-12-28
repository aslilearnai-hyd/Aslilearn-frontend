import { Circle, CircleCheck } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '../data/session';
import { Boxes, Button, Card, Head, IconButton } from '../kit/basics';
import { useFinished, useLesson, useTick } from './data';
import { isLesson, lessonNote, lessonTitle, type Content } from '../shared/lesson';
import { LibraryGroup, LibraryRow } from '../shared/LibraryRow';
import { lastStop } from '../shared/resume';
import { lessonPath } from './learn';
import '../shared/learn.css';

function useDone(lesson: Content) {
  const { toast } = useToast();
  const { finished, ready } = useFinished();
  const tick = useTick(), done = finished.done.has(lesson._id);
  const change = () => !tick.isPending && tick.mutate({ contentId: lesson._id, completed: !done, progress: done ? 0 : 100 }, { onError: (e) => toast({ variant: 'destructive', title: 'Not saved', description: e.message }) });
  return { done, change, busy: tick.isPending, ready };
}
export function DoneButton({ lesson }: { lesson: Content }) {
  const { done, change, busy, ready } = useDone(lesson);
  return <Button look={done ? 'plain' : 'main'} icon={done ? CircleCheck : Circle} busy={busy} disabled={!ready} aria-pressed={done} className={done ? 'is-done' : ''} onClick={change}>{done ? 'Done' : 'Mark as done'}</Button>;
}
function DoneMark({ lesson }: { lesson: Content }) {
  const { done, change, ready } = useDone(lesson);
  return <IconButton icon={done ? CircleCheck : Circle} label={`${lessonTitle(lesson)}: ${done ? 'done. Mark as not done' : 'mark as done'}`} disabled={!ready} aria-pressed={done} className={done ? 'is-done' : ''} onClick={change} />;
}

export function LessonRow({ lesson, where, note }: { lesson: Content; where?: boolean; note?: string }) {
  return <LibraryRow lesson={lesson} href={lessonPath(lesson)} where={where} note={note} action={isLesson(lesson) ? <DoneMark lesson={lesson} /> : undefined} />;
}
export const LessonGroup = ({ where, ...group }: { title: string; lessons: Content[]; where?: boolean; first?: number }) => (
  <LibraryGroup {...group} row={(l) => <LessonRow key={l._id} lesson={l} where={where} />} />
);

/** The lesson or book that was open last on this device, until it is done. */
export function Continue() {
  const stop = lastStop(useUser()._id), { lesson } = useLesson(stop?.id ?? null, stop?.subject), { finished, ready } = useFinished();
  if (!ready || !lesson || finished.done.has(lesson._id)) return null;
  const note = [lesson.subject?.name, stop!.page && stop!.pages ? `page ${stop!.page} of ${stop!.pages}` : lessonNote(lesson)].filter(Boolean).join(', ');
  return <Card><Head title="Go on where you stopped" /><Boxes><LessonRow lesson={lesson} note={note} /></Boxes></Card>;
}
