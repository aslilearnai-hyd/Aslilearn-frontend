import { useParams } from 'wouter';
import { useApi } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Boxes, Card, Chip, Head, Meter, Row } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { dayWords } from '../lib/dates';
import { plural } from '../lib/text';
import { Facts } from '../shared/Facts';
import { useClasses, useHomework } from './data';
import { RemarksCard } from './RemarksCard';
import { longName, type Pupil } from './rules';
import '../shared/office.css';

type Part = { key: string; subject: string; accuracy: number };
type Exam = {
  _id: string; examTitle: string; percentage: number; obtainedMarks: number; totalMarks: number; completedAt: string; attempts: number;
};
type Exams = { data: Exam[]; summary: { distinctExams: number; averagePercentage: number | null; subjectAverages: (Part & { exams: number })[] } };

function ExamsCard({ id }: { id: string }) {
  const { data, isError, refetch } = useApi<Exams>(`/api/teacher/students/${id}/performance`), s = data?.summary;
  return (
    <Card>
      <Head title="Exams" note={s?.distinctExams ? `${plural(s.distinctExams, 'exam')}, ${s.averagePercentage}% on average. The best try of each exam counts.`
        : undefined} />
      {!data || !s ? (isError ? <Failed what="The exams" onRetry={() => void refetch()} /> : <Loading rows={4} label="Loading the exams" />)
        : !data.data.length ? <Empty picture="paper" title="No exam written yet" text="After the first exam its marks show here." /> : <>
          {s.subjectAverages.length > 0 && (
            <ul className="bars">{s.subjectAverages.map((x) => (
              <li key={x.key}><p><b>{x.subject}</b><span>{Math.round(x.accuracy)}% right</span></p><Meter value={x.accuracy} label={x.subject} /></li>
            ))}</ul>
          )}
          <DataTable<Exam> label="Exams" rows={data.data} rowKey={(e) => e._id} step={8} empty={null} columns={[
            { key: 'title', head: 'Exam', sort: (e) => e.examTitle, cell: (e) => (
              <span className="person"><span><b>{e.examTitle}</b><small>{e.attempts > 1 ? `Best of ${e.attempts} tries` : 'One try'}</small></span></span>
            ) },
            { key: 'marks', head: 'Marks', sort: (e) => e.percentage, cell: (e) => `${e.obtainedMarks} of ${e.totalMarks} (${e.percentage}%)` },
            { key: 'day', head: 'Written', sort: (e) => e.completedAt, cell: (e) => dayWords(e.completedAt) },
          ]} />
        </>}
    </Card>
  );
}


function HomeworkCard({ pupil }: { pupil: Pupil }) {
  const { work, failed, retry } = useHomework();
  const list = work?.flatMap((w) => {
    const done = w.handed.find((h) => h.pupil._id === pupil._id);
    return done || w.missing.some((p) => p._id === pupil._id) ? [{ w, done }] : [];
  }) ?? [];
  return (
    <Card>
      <Head title="Homework" note={list.length ? `${list.filter((x) => x.done).length} of ${list.length} handed in` : undefined} />
      {!work ? (failed ? <Failed what="The homework" onRetry={retry} /> : <Loading label="Loading the homework" />)
        : !list.length ? <Empty picture="notebook" title="No homework yet" text="Homework for this class shows here." />
        : <Boxes>{list.map(({ w, done }) => (
            <Row key={w._id} href={`/teacher/homework?id=${w._id}`} lead={<Thing name="notebook" />} title={w.title}
              note={[w.subject?.name, w.deadline && `until ${dayWords(w.deadline)}`].filter(Boolean).join(', ')}
            ><Chip tone={done ? 'ok' : w.open ? 'info' : 'warn'}>{done ? 'Handed in' : w.open ? 'Not yet' : 'Missing'}</Chip></Row>
          ))}</Boxes>}
    </Card>
  );
}

export default function Student() {
  const { id = '' } = useParams<{ id: string }>(), { pupils, noPupils, retry } = useClasses(), p = pupils?.find((x) => x._id === id);
  const back: [string, string] = ['/teacher/students', 'Students'];
  if (!p) {
    return (
      <Sheet title="Student" back={back}><Card>
        {pupils ? <Empty picture="people" title="This student is not in your classes" text="They may have changed the class or left the school." />
          : noPupils ? <Failed what="The student" onRetry={retry} /> : <Loading rows={5} label="Loading the student" />}
      </Card></Sheet>
    );
  }
  return (
    <Sheet title={p.fullName} note={p.assignedClass ? longName(p.assignedClass) : undefined} back={back}
      actions={p.isActive === false && <Chip tone="warn">Switched off</Chip>}>
      <Card><Facts items={[
        ['Email', p.email], ['Phone', p.phone || 'None'], ['Last sign-in', dayWords(p.lastLogin, 'Never')],
      ]} /></Card>
      <RemarksCard pupil={p} />
      <ExamsCard id={id} />
      <HomeworkCard pupil={p} />
    </Sheet>
  );
}
