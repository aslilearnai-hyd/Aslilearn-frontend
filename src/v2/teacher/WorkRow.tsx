import { useReach } from '../frame/reach';
import { Chip, Row } from '../kit/basics';
import { Thing } from '../kit/Thing';
import { dayWords, dueLabel } from '../lib/dates';
import type { Work } from './homework-rules';

/** One homework in a list. `cls`: count only this section. */
export function WorkRow({ work: w, cls }: { work: Work; cls?: string }) {
  const inClass = (p: { assignedClass?: { _id: string } | null }) => !cls || p.assignedClass?._id === cls;
  const handed = w.handed.filter((h) => inClass(h.pupil)).length, all = handed + w.missing.filter(inClass).length;
  const href = `/teacher/homework?id=${w._id}${cls ? `&class=${cls}` : ''}`, reach = useReach();
  return (
    <Row
      href={reach(href) ? href : undefined} lead={<Thing name="notebook" />} title={w.title}
      note={[
        w.subject?.name, !cls && (w.classNumber ? `Class ${w.classNumber}` : 'All classes'), `${handed} of ${all} handed in`,
          !w.mine && 'given by somebody else',
      ].filter(Boolean).join(', ')}
    ><Chip tone={w.open ? 'info' : 'ok'}>{!w.deadline ? 'No last day' : w.open ? dueLabel(w.deadline).text.replace('Due', 'Until')
      : dayWords(w.deadline)}</Chip></Row>
  );
}
