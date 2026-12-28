import { useState } from 'react';
import { Download } from 'lucide-react';
import { useParams } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Avatar, Button, Card } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { DateField } from '../kit/DateField';
import { SearchBox } from '../kit/Field';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { dayWords } from '../lib/dates';
import { plural, spent, typedWords } from '../lib/text';
import { useAddress, useTyped } from '../shared/address';
import { stateOf } from '../shared/exam';
import { shortName } from '../shared/people';
import { ClassSelect } from './ClassSelect';
import { NoExam } from './Exam';
import { useExam } from './exam-data';
import { chosenTries, placeOf, triesOf, type Result, type Try, type Which } from './tries-rules';
import '../shared/office.css';

export default function Tries() {
  const { id = '' } = useParams<{ id: string }>(), x = useExam(id), { q, set } = useAddress(), [typed, setTyped] = useTyped(),
    [busy, setBusy] = useState(false), { toast } = useToast();
  const { data, isError, refetch } = useData<Result[]>(`/api/admin/exam-results?examId=${id}`), { exam, all: classes, pupils, cls } = x;
  if (!exam || !classes || !pupils) return <NoExam of={x} />;
  const tries = data && triesOf(data, pupils), numbers = [...new Set(tries?.map((t) => t.attemptNumber))].sort((a, b) => a - b), asked = q.get('try') ?? '';
  const which: Which = asked === 'all' || numbers.includes(Number(asked)) ? asked as Which : 'best', from = q.get('from') ?? '', to = q.get('to') ?? '';
  const ranked = tries ? chosenTries(tries, { cls, which, from, to }) : [], words = typedWords(typed),
    rows = ranked.filter((t) => words.every((w) => t.userId.fullName.toLowerCase().includes(w)));
  const nameOf = new Map(classes.map((c) => [c.id, shortName(c)]));
  const asExcel = async () => {
    setBusy(true);
    await import('@/lib/school-performance-analysis-excel').then((m) => m.downloadSchoolPerformanceAnalysisExcel(exam.title, rows)).catch(() =>
      toast({ title: 'The file could not be made. Try again.', variant: 'destructive' }));
    setBusy(false);
  };
  return (
    <Sheet title="All tries" note={exam.title} back={[`/admin/exams/${id}${cls ? `?class=${cls}` : ''}`, 'The exam']}
      actions={stateOf(exam) === 'over' && rows.length > 0 && <Button look="plain" icon={Download} busy={busy}
        onClick={() => void asExcel()}>Save as Excel</Button>}>
      <Card>
        {!tries ? (isError ? <Failed what="The results" onRetry={() => void refetch()} /> : <Loading rows={8} label="Loading the results" />) : <>
          <div className="form-line">
            <ClassSelect classes={x.classes ?? []} first={[{ value: '', label: 'All classes' }]} value={cls} onChange={(v) => set('class', v)} />
            <Select label="Which try" value={which} onChange={(v) => set('try', v === 'best' ? '' : v)}
              options={[{ value: 'best', label: 'The best of each student' }, { value: 'all', label: 'All' },
                ...numbers.map((n) => ({ value: String(n), label: `Try ${n}` }))]} />
            <DateField optional label="From" value={from} max={new Date()} onChange={(v) => set('from', v)} />
            <DateField optional label="To" value={to} max={new Date()} onChange={(v) => set('to', v)} />
          </div>
          <div className="find-line"><SearchBox label="Name of the student" value={typed} onChange={setTyped} /></div>
          <DataTable<Try> key={`${which}${cls}${from}${to}`} label="Tries" rows={rows} rowKey={(t) => t._id}
            empty={<Empty picture="paper" title={tries.length ? 'Nothing fits' : 'Nobody wrote it yet'}
              text={tries.length ? 'Try another day, class or name.' : 'After the first student hands in, the marks show here.'} />} columns={[
            { key: 'place', head: 'Place', cell: (t) => placeOf(ranked, t) },
            { key: 'name', head: 'Student', sort: (t) => t.userId.fullName,
              cell: (t) => <span className="person"><Avatar name={t.userId.fullName} /><span><b>{t.userId.fullName}</b><small>{[nameOf.get(t.classId),
                `Try ${t.attemptNumber}`].filter(Boolean).join(', ')}</small></span></span> },
            { key: 'marks', head: 'Marks', sort: (t) => t.percent, cell: (t) => `${t.obtainedMarks ?? 0} of ${t.totalMarks ?? 0} (${Math.round(t.percent)}%)` },
            { key: 'right', head: 'Right', sort: (t) => t.correctAnswers, cell: (t) => t.correctAnswers ?? 0 },
            { key: 'wrong', head: 'Wrong', sort: (t) => t.wrongAnswers, cell: (t) => t.wrongAnswers ?? 0 },
            { key: 'left', head: 'Left out', wideOnly: true, sort: (t) => t.unattempted, cell: (t) => t.unattempted ?? 0 },
            { key: 'time', head: 'Time', wideOnly: true, sort: (t) => t.timeTaken, cell: (t) => (t.timeTaken ? spent(t.timeTaken) : '–') },
            { key: 'day', head: 'Handed in', sort: (t) => t.completedAt, cell: (t) => dayWords(t.completedAt, '–') },
          ]} />
          <p className="soft">{plural(new Set(rows.map((t) => t.userId._id)).size, 'student')}. Students who were removed from the school are not counted.</p>
        </>}
      </Card>
    </Sheet>
  );
}
