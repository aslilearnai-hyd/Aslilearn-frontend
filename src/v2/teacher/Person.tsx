import { Link } from 'wouter';
import { useReach } from '../frame/reach';
import { Avatar } from '../kit/basics';
import { shortName, type Pupil } from './rules';

/** A student in a table, with the way to their page when the school lets the teacher open it. */
export function Person({ of: p, note = `Class ${shortName(p.assignedClass ?? {})}` }: { of: Pupil; note?: string }) {
  const href = `/teacher/students/${p._id}`, body = <><Avatar name={p.fullName} /><span><b>{p.fullName}</b><small>{note}</small></span></>;
  return useReach()(href) ? <Link href={href} className="person">{body}</Link> : <span className="person">{body}</span>;
}
