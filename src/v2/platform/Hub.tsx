import { Link } from 'wouter';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Card, Head, Row, Stats } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Empty, Failed, Loading } from '../kit/States';
import { BoardsCompared } from './BoardsCompared';
import { HUB } from './data';
import '../shared/office.css';

type Part = { adminId: string; schoolName: string; adminName: string; students: number; teachers: number; examAttempts: number; participationRate: string; averageScore: string };
type Hub = { stats: { students: number; teachers: number; admins: number; contents: number; exams: number; examResults: number; averageScore: string; participationRate: string }; topPerformers: { studentName: string; examTitle: string; percentage: number; marks: string }[]; schoolParticipation: Part[] };

/** The one hub that holds the content of all boards. */
export default function HubPage() {
  const { data, isError, refetch } = useData<Hub>(`/api/super-admin/boards/${HUB}/dashboard`), s = data?.stats;
  return (
    <Sheet note="The content of all boards on one platform.">
      {!data || !s ? <Card>{isError ? <Failed what="This board" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the board" />}</Card> : <>
        <Stats items={[
          { value: s.students.toLocaleString('en-IN'), title: 'Students', note: `${Math.round(+s.participationRate)}% took an exam`, picture: 'people' }, { value: `${s.teachers}`, title: 'Teachers', note: `in ${s.admins} schools`, picture: 'notebook' },
          { value: `${s.exams}`, title: 'Exams', note: `${s.examResults} results in all`, picture: 'certificate' }, { value: `${Math.round(+s.averageScore)}%`, title: 'Average score', note: 'over all results', picture: 'chart' },
        ]} />
        <BoardsCompared />
        <Card><Head title="Schools that take part" /><DataTable label="Schools that take part" rows={data.schoolParticipation} rowKey={(p) => p.adminId} step={10} empty={<Empty picture="people" title="No schools yet" text="Schools show here as soon as they are added." />} columns={[
          { key: 'name', head: 'School', sort: (p) => p.schoolName || p.adminName, cell: (p) => <Link href={`/super-admin/schools/${p.adminId}`}><b>{p.schoolName || p.adminName}</b></Link> },
          { key: 'students', head: 'Students', sort: (p) => p.students, cell: (p) => p.students }, { key: 'teachers', head: 'Teachers', wideOnly: true, sort: (p) => p.teachers, cell: (p) => p.teachers },
          { key: 'took', head: 'Took an exam', sort: (p) => +p.participationRate, cell: (p) => `${Math.round(+p.participationRate)}%` }, { key: 'score', head: 'Average', sort: (p) => +p.averageScore, cell: (p) => (p.examAttempts ? `${Math.round(+p.averageScore)}%` : '–') }]} /></Card>
        {data.topPerformers.length > 0 && <Card><Head title="Best results" /><ol className="rows best">{data.topPerformers.slice(0, 5).map((p, i) => <Row key={i} lead={<b className="place">{i + 1}</b>} title={p.studentName} note={p.examTitle}><b>{Math.round(p.percentage)}%</b><span className="soft">{p.marks.replace('/', ' of ')}</span></Row>)}</ol></Card>}
      </>}
    </Sheet>
  );
}
