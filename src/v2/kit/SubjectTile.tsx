import { Link } from 'wouter';
import { plural } from '../lib/text';
import { Drawing } from './Drawing';
import { subjectLook } from './Thing';

/** A subject with its drawing. `done`: lessons finished (Learn). `percent`: exams and lessons together (Home): the same drawing and colour everywhere. No number when nothing is known yet: 0% would say something else. */
export function SubjectTile({ name, lessons, done, percent, href }: { name: string; lessons: number; done?: number; percent?: number; href: string }) {
  const { drawing, hue } = subjectLook(name);
  return (
    <Link href={href} className={`subject hue-${hue}`}>
      <h3>{name}</h3>
      <p>{lessons ? plural(lessons, 'lesson') : 'No lessons yet'}</p>
      <div>{done !== undefined && lessons > 0 ? <p><strong>{done}</strong><small>done</small></p> : percent !== undefined && <p><strong>{percent}%</strong><small>exams, lessons</small></p>}<Drawing name={drawing} /></div>
    </Link>
  );
}
