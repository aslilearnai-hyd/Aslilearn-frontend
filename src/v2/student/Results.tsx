import { useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { Download } from 'lucide-react';
import { useLocation, useSearch } from 'wouter';
import { saveText } from '../data/download';
import { useUser } from '../data/session';
import { open } from '../frame/access';
import { Sheet } from '../frame/Frame';
import { Boxes, Button, Card, Chip, Head, Meter } from '../kit/basics';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { dayKey } from '../lib/dates';
import { csv, plural } from '../lib/text';
import { useExams, useOffline, useRanks, useResults } from './data';
import { DoneRow } from './DoneRow';
import { examLists } from './exam-rules';
import { grade, toneOf } from './paper';
import { offline, type Offline } from './progress-rules';
import { Score } from './Score';

const nameOf = (t: Offline) => t.testTitle || (t.testNo ? `Test ${t.testNo}` : 'Test on paper');
const dayOf = (t: Offline) => (t.testDate ? format(parseISO(dayKey(t.testDate)), 'd MMMM yyyy') : '');

/** Tests on paper that the school scanned and gave to this student. */
function Paper() {
  const { data, isError, refetch } = useOffline(true), chosen = new URLSearchParams(useSearch()).get('test'), [, go] = useLocation();
  const list = data?.history ?? [], at = Math.max(0, list.findIndex((t) => t._id === chosen)), test = list[at];
  if (!data) return <Card><Head title="Tests on paper" />{isError ? <Failed what="Your tests on paper" onRetry={() => void refetch()} /> : <Loading label="Loading your tests on paper" />}</Card>;
  if (!test) return <Card><Head title="Tests on paper" /><Empty picture="paper" title="No tests on paper yet" text="When your school scans your answer sheet, your marks show here." /></Card>;
  const { subjects, percent, rank, change } = offline(test, list[at + 1]);
  const save = () => {
    const rows = [['Field', 'Value'], ['Test', nameOf(test)], ['Day', dayOf(test)], ['Percent', test.percentage], ['Marks', test.totalMarks], ['Rank', rank ?? ''], ...subjects.map((s) => [s.name, `${s.right} right, ${s.wrong} wrong, ${s.left} left out, ${s.marks} marks`])];
    saveText(csv(rows), `${nameOf(test).replace(/[^\w-]+/g, '-')}.csv`);
  };
  return (
    <>
      <Card>
        <Head title="Tests on paper" note={plural(list.length, 'test')} />
        {list.length > 1 && <div className="filter"><Select label="Which test" options={list.map((t) => ({ value: t._id, label: nameOf(t), note: [dayOf(t), `${t.percentage}%`].filter(Boolean).join(', ') }))} value={test._id} onChange={(id) => go(`/student/results?test=${id}`, { replace: true })} /></div>}
      </Card>
      <Score percent={percent} title={nameOf(test)} action={<Button look="plain" icon={Download} onClick={save}>Save as a table</Button>}>
        <p>{[dayOf(test), plural(test.totalMarks, 'mark'), `grade ${grade(percent)}`, rank && `rank ${rank}`].filter(Boolean).join(', ')}</p>
        {change !== undefined && <p>{change ? `${Math.abs(change)}% ${change > 0 ? 'better' : 'less'} than the test before.` : 'The same as the test before.'}</p>}
      </Score>
      {subjects.length > 0 && <Card><Head title="Subjects of this test" /><ul className="bars">{subjects.map((s) => (
        <li key={s.name}><p><b>{s.name}</b><Chip tone={toneOf(s.percent)}>{s.percent}% right</Chip></p><Meter value={s.percent} label={s.name} tone={toneOf(s.percent)} /><small>{s.right} right, {s.wrong} wrong, {s.left} left out, {plural(s.marks, 'mark')}</small></li>
      ))}</ul></Card>}
    </>
  );
}

function Online() {
  const exams = useExams(), results = useResults(), ranks = useRanks();
  const done = useMemo(() => examLists(exams.data ?? [], results.data ?? [], ranks.data).done, [exams.data, results.data, ranks.data]);
  const failed = (exams.isError && !exams.data) || (results.isError && !results.data);
  return (
    <Card>
      <Head title="Online exams" note="Open one to see every answer." />
      {failed ? <Failed what="Your results" onRetry={() => { void exams.refetch(); void results.refetch(); }} /> : !exams.data || !results.data ? <Loading label="Loading your results" />
        : done.length ? <Boxes>{done.map((d) => <DoneRow key={d.examId} taken={d} />)}</Boxes> : <Empty picture="certificate" title="No results yet" text="After your first exam its result shows here." />}
    </Card>
  );
}

/** Every result in one place. The school can switch off each of the two parts. */
export default function Results() {
  const user = useUser(), online = open({ feature: 'Exams' }, user), paper = open({ feature: 'Offline Results', school: true }, user);
  return (
    <Sheet>
      {online && <Online />}
      {paper && <Paper />}
      {!online && !paper && <Card><Empty picture="certificate" title="No results here" text="Your school shows results in another way. Ask your teacher." /></Card>}
    </Sheet>
  );
}
