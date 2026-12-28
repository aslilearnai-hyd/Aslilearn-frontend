import { inOrder, kindOf, lessonWords, type Content } from '../shared/lesson.ts';

/** The subject goes with it: its list is where the lesson is found again (see useContents). */
export function lessonPath(c: Pick<Content, '_id' | 'fileUrl' | 'type' | 'subject'>) {
  const subject = c.subject ? `&subject=${c.subject._id}` : '';
  return c.type === 'Homework' ? `/student/homework?id=${c._id}` : kindOf(c) === 'book' ? `/pdf-reader?lesson=${c._id}${subject}` : `/student/lesson?id=${c._id}${subject}`;
}

/** What to open next: unfinished ones after `id` in chapter order, then those before it. */
export function nextLessons(lessons: Content[], done: Set<string>, id?: string): Content[] {
  const list = inOrder(lessons), at = list.findIndex((c) => c._id === id);
  return [...list.slice(at + 1), ...list.slice(0, Math.max(at, 0))].filter((c) => !done.has(c._id));
}

/** Lessons about a topic the student got wrong in an exam. */
export const forTopic = (lessons: Content[], topic: string) => (topic.trim() ? lessons.filter((c) => lessonWords(c).includes(topic.trim().toLowerCase())) : []);
