import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Boxes, Button, Card, Chip, Head, Row } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { dayKey } from '../lib/dates';
import { useHomework } from './data';
import { Remarks, RiskReports } from './FromSchool';
import './progress.css';

type Entry = { _id: string; forDate: string; title?: string; content: string; classDisplay?: string; teacherId?: { fullName?: string } | null };
const LIMIT = 40;
/** What the teachers wrote about the lessons of each day. */
function Diary() {
  const { data, isError, refetch } = useData<Entry[]>(`/api/student/teacher-work-diary?limit=${LIMIT}`), [all, setAll] = useState(false);
  return (
    <Card>
      <Head title="What your class did" note="Written by your teachers for each day" />
      {!data ? (isError ? <Failed what="The notes of your teachers" onRetry={() => void refetch()} /> : <Loading label="Loading the notes of your teachers" />)
        : !data.length ? <Empty picture="chat" title="No notes yet" text="Your teachers can write here what the class did each day." /> : (
          <>
            <ul className="diary">{(all ? data : data.slice(0, 5)).map((e) => (
              <li key={e._id}><p>{[format(parseISO(dayKey(e.forDate)), 'EEEE, d MMMM'), e.teacherId?.fullName, e.classDisplay].filter(Boolean).join(', ')}</p>{e.title && <h3>{e.title}</h3>}<p className="diary-text">{e.content}</p></li>
            ))}</ul>
            {data.length > 5 && <div className="card-actions"><Button look="plain" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${data.length}`}</Button></div>}
          </>
        )}
    </Card>
  );
}

/** Homework with marks or words of the teacher. */
function Marked() {
  const { work, failed, retry } = useHomework(), list = work?.done.filter((w) => w.handed!.grade !== undefined || w.handed!.feedback) ?? [];
  return (
    <Card>
      <Head title="Marked homework" />
      {!work ? (failed ? <Failed what="Your homework" onRetry={retry} /> : <Loading label="Loading your homework" />)
        : !list.length ? <Empty picture="notebook" title="Nothing marked yet" text="Marks and comments on your homework show here." />
        : <Boxes>{list.map((w) => <Row key={w._id} href={`/student/homework?id=${w._id}`} lead={<Thing name="notebook" />} title={w.title} note={w.handed!.feedback || w.subject?.name}>{w.handed!.grade !== undefined && <Chip>{w.handed!.grade} of 100</Chip>}</Row>)}</Boxes>}
    </Card>
  );
}

export default function FromTeachers() { return <Sheet><RiskReports /><Remarks all /><Marked /><Diary /></Sheet>; }
