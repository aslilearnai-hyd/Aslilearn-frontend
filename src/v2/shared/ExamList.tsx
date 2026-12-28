import type { ReactNode } from 'react';
import { Boxes, Card, Row } from '../kit/basics';
import { SearchBox, Segment } from '../kit/Field';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectIcon } from '../kit/Thing';
import { dayWords } from '../lib/dates';
import { classWords, plural, typedWords } from '../lib/text';
import { useAddress, useTyped } from './address';
import { stateOf, STATES, subjectName, type Exam, type State } from './exam';

export type ListedExam = Exam & { classNumber?: string; assignedClasses?: string[] };
const EMPTY: Record<State, string> = { over: 'No exam is over yet', open: 'No exam is open now', coming: 'No exam is planned' };

/** Exams to look at. `exams` missing: still loading, or `failed`. `pick`: the choice of a class. `end`: more about an exam. */
export function ExamList<T extends ListedExam>({ exams, failed, retry, pick, href, end }: {
  exams?: T[]; failed: boolean; retry: () => void; pick: ReactNode; href: (e: T) => string; end?: (e: T, state: State) => ReactNode;
}) {
  const { q, set } = useAddress(), [typed, setTyped] = useTyped(), subject = q.get('subject') ?? '', words = typedWords(typed), asked = q.get('show');
  if (!exams) return <Card>{failed ? <Failed what="The exams" onRetry={retry} /> : <Loading rows={6} label="Loading the exams" />}</Card>;
  const show: State = asked === 'open' || asked === 'coming' ? asked : 'over', subjects = [...new Set(exams.map((e) => subjectName(e.subject)))].filter(Boolean).sort();
  const fits = exams.filter((e) => (!subject || subjectName(e.subject) === subject) && words.every((w) => e.title.toLowerCase().includes(w)));
  const of = (s: State) => fits.filter((e) => stateOf(e) === s).sort((a, b) => (s === 'over' ? -1 : 1) * a.startDate.localeCompare(b.startDate)), list = of(show);
  const when = (e: T) => (show === 'over' ? `ended ${dayWords(e.endDate)}` : show === 'open' ? `until ${dayWords(e.endDate)}` : `starts ${dayWords(e.startDate)}`);
  return (
    <Card>
      <div className="find-line">
        <SearchBox label="Name of the exam" value={typed} onChange={setTyped} />
        {pick}
        {subjects.length > 1 && <Select hideLabel label="Subject" value={subject} onChange={(v) => set('subject', v)}
          options={[{ value: '', label: 'All subjects' }, ...subjects.map((value) => ({ value, label: value }))]} />}
        <Segment label="Which exams" value={show} onChange={(v) => set('show', v === 'over' ? '' : v)}
          options={(['over', 'open', 'coming'] as const).map((value) => ({ value, label: `${STATES[value][0]} (${of(value).length})` }))} />
      </div>
      {list.length ? (
        <Boxes first={12}>{list.map((e) => (
          <Row key={e._id} href={href(e)} lead={<SubjectIcon name={subjectName(e.subject)} />} title={e.title}
            note={[subjectName(e.subject), (e.assignedClasses?.length ? e.assignedClasses : [e.classNumber ?? '']).filter(Boolean).map(classWords).join(' and '), when(e),
              plural(e.totalQuestions, 'question')].filter(Boolean).join(', ')}>{end?.(e, show)}</Row>
        ))}</Boxes>
      ) : <Empty picture="paper" title={typed || subject ? 'Nothing fits' : EMPTY[show]} text={typed || subject ? 'Try another word or subject.' : 'The platform office plans the exams.'} />}
    </Card>
  );
}
