import { useSearch } from 'wouter';
import BookReader from '../BookReader';
import { useLesson, useLessonPath, usePortal } from './library';

export default function Book() {
  return <BookReader {...useLesson(new URLSearchParams(useSearch()).get('lesson'))} place={useLessonPath()} giver={usePortal().giver} />;
}
