import { useSearch } from 'wouter';
import BookReader from '../shared/BookReader';
import { useLesson } from './data';
import { lessonPath } from './learn';
import { DoneButton } from './LessonRow';

export default function Book() {
  const query = new URLSearchParams(useSearch()), found = useLesson(query.get('lesson'), query.get('subject') ?? '');
  return <BookReader {...found} place={lessonPath} end={(l) => <DoneButton lesson={l} />} />;
}
