import { parseISO } from 'date-fns';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Card, Head } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox } from '../kit/Field';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { dayKey, dayWords } from '../lib/dates';
import { plural, typedWords } from '../lib/text';
import { scoreColumns } from '../shared/paper-columns';
import { testName, type Sheet as Paper } from '../shared/papers';
import { useTyped } from '../shared/address';
import { NoClass } from './Classes';
import { ClassPick, useFilters } from './ClassPick';
import { useClasses } from './data';
import { Person } from './Person';
import '../shared/office.css';

type Line = Paper & { batchId: string; testNo: string; testTitle: string; testDate: string | null };
/** The server sends no more. */
const MOST = 500;
const dayOf = (l: Line) => (l.testDate ? dayWords(parseISO(dayKey(l.testDate))) : '');

/** Results of tests on paper, one test at a time. */
export default function Papers() {
  const { classes, pupils, failed, noPupils, retry } = useClasses(), { q, set, cls } = useFilters(classes), [typed, setTyped] = useTyped();
  // without a class the server would send the results of the whole school
  const { data, isError, refetch } = useData<Line[]>('/api/teacher/omr-results', { enabled: Boolean(classes?.length) });
  if (classes && !classes.length) return <Sheet><NoClass /></Sheet>;
  const tests = [...new Map((data ?? []).map((l) => [l.batchId, l])).values()].sort((a, b) => (b.testDate ?? '').localeCompare(a.testDate ?? ''));
  const test = tests.find((t) => t.batchId === q.get('test')) ?? tests[0], words = typedWords(typed);
  const all = (data ?? []).filter((l) => l.batchId === test?.batchId).flatMap((l) => { const pupil = pupils?.find((p) => p._id === l.userId);
    return pupil ? [{ ...l, pupil }] : []; });
  const rows = all.filter((l) => (!cls || l.pupil.assignedClass?._id === cls._id) && words.every((w) => l.pupil.fullName.toLowerCase().includes(w)));
  return (
    <Sheet note="Tests on paper, read by the scanner of the answer sheets.">
      <Card>
        {!data || !classes || !pupils ? (isError || failed || noPupils ? <Failed what="The results" onRetry={() => { retry(); void refetch(); }} />
          : <Loading rows={6} label="Loading the results" />)
          : !test ? <Empty picture="paper" title="No results yet"
            text="They show here when the school has uploaded a test and given each sheet its student." /> : <>
            {tests.length > 1 && <div className="find-line"><Select label="Test" value={test.batchId} onChange={(v) => set('test', v)}
              options={tests.map((t) => ({ value: t.batchId, label: testName(t), note: dayOf(t) }))} /></div>}
            <Head title={testName(test)} note={[dayOf(test), plural(all.length, 'student')].filter(Boolean).join(', ')} />
            {data.length >= MOST && <p className="soft points">Only the newest {MOST} results are here. The oldest test may lack some students.</p>}
            <div className="find-line">
              <SearchBox label="Name of the student" value={typed} onChange={setTyped} />
              <ClassPick hideLabel classes={classes} value={cls} onChange={(v) => set('class', v)} />
            </div>
            <DataTable label="Results" rows={rows} rowKey={(l) => l._id}
              empty={<Empty picture="people" title="Nobody fits" text="Try another name or class." />}
              columns={[{ key: 'name', head: 'Student', sort: (l) => l.pupil.fullName, cell: (l) => <Person of={l.pupil} /> }, ...scoreColumns(rows)]} />
          </>}
      </Card>
    </Sheet>
  );
}
