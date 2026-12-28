import type { Content } from '../lesson';
import { LibraryGroup, LibraryRow } from '../LibraryRow';
import { classOf, useLessonPath } from './library';

export function LessonGroup({ where, ...group }: { title: string; lessons: Content[]; where?: boolean; first?: number }) {
  const path = useLessonPath();
  return <LibraryGroup {...group} row={(l) => <LibraryRow key={l._id} lesson={l} href={path(l)} where={where} cls={classOf(l)} />} />;
}
