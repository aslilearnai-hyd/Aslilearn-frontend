import { useEffect } from 'react';
import type { FinderProps } from '../pages';
import { lessonTitle } from '../shared/lesson';
import { useLibrary } from './data';
import { lessonPath } from './learn';

/** The search of a student finds subjects, chapters and books too. */
export default function StudentFinder({ onFound }: FinderProps) {
  const { subjects, contents } = useLibrary();
  useEffect(() => onFound([
    ...subjects.map((s) => ({ value: `/subject/${s._id}`, label: s.name, group: 'Subjects' })),
    ...contents.filter((c) => c.subject).map((c) => ({ value: lessonPath(c), label: lessonTitle(c), note: c.subject!.name, group: 'Lessons' })),
  ]), [subjects, contents, onFound]);
  return null;
}
