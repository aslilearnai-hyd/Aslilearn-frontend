import { Link, useParams, useSearch } from 'wouter';
import { useReach } from '../frame/reach';
import { Sheet } from '../frame/Frame';
import { Boxes, buttonClass, Card, Head, Tabs } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { useClasses, useHomework, useMe } from './data';
import { DiaryPart } from './DiaryPart';
import { isFor } from './homework-rules';
import { longName, taught, type ClassRow } from './rules';
import { StudentTable } from './StudentTable';
import { WorkRow } from './WorkRow';

function Homework({ of: c }: { of: ClassRow }) {
  const { work, failed, retry } = useHomework(), list = work?.filter((w) => isFor(w, c)) ?? [];
  return (
    <Card>
      <Head title="Homework" note={`For every section of class ${c.classNumber}: homework goes to a class number.`} />
      {!work ? (failed ? <Failed what="The homework" onRetry={retry} /> : <Loading label="Loading the homework" />)
        : !list.length ? <Empty picture="notebook" title="No homework yet" text="What you give this class shows here." />
        : <Boxes>{list.map((w) => <WorkRow key={w._id} work={w} cls={c._id} />)}</Boxes>}
    </Card>
  );
}

const PARTS = { '': 'Students', homework: 'Homework', diary: 'Diary' };
export default function Class() {
  const { id = '' } = useParams<{ id: string }>(), show = new URLSearchParams(useSearch()).get('show') ?? '';
  const reach = useReach(), work = reach('/teacher/homework');
  const { classes, pupils, failed, noPupils, retry } = useClasses(), mine = useMe().data?.subjects.map((s) => s._id) ?? [];
  const c = classes?.find((x) => x._id === id), own = pupils?.filter((p) => p.assignedClass?._id === id);
  const back: [string, string] = ['/teacher/classes', 'Classes'];
  if (!c) {
    return (
      <Sheet title="Class" back={back}><Card>
        {classes ? <Empty picture="people" title="This is not one of your classes" text="It may have a new teacher, or it is closed." />
          : failed ? <Failed what="The class" onRetry={retry} /> : <Loading rows={5} label="Loading the class" />}
      </Card></Sheet>
    );
  }
  return (
    <Sheet
      title={longName(c)} back={back} note={[own && plural(own.length, 'student'), taught(c, mine).join(', ')].filter(Boolean).join(', ')}
      actions={<>
        {work && <Link href={`/teacher/homework/new?class=${c.classNumber}`} className={buttonClass()}>Give homework</Link>}
        {reach('/teacher/tools') && <Link href={`/teacher/tools?class=${c.classNumber}`} className={buttonClass('plain')}>AI tools</Link>}
      </>}
    >
      <Tabs label={`Parts of ${longName(c)}`} items={Object.entries(PARTS).filter(([key]) => key !== 'homework' || work).map(([key, text]) => ({
        text, href: `/teacher/classes/${id}${key && `?show=${key}`}`, here: key === show,
      }))} />
      {show === 'homework' && work ? <Homework of={c} /> : show === 'diary' ? <DiaryPart classes={[c]} only /> : (
        <Card>
          <Head title="Students" />
          {!own ? (noPupils ? <Failed what="The students" onRetry={retry} /> : <Loading rows={6} label="Loading the students" />)
            : own.length ? <StudentTable rows={own} />
            : <Empty picture="people" title="Nobody is in this class yet" text="The school office adds the students." />}
        </Card>
      )}
    </Sheet>
  );
}
