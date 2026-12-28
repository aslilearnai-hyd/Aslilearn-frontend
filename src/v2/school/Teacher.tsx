import { useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { useData } from '../data/api';
import { useSave } from '../data/save';
import { Sheet } from '../frame/Frame';
import { Boxes, Button, Card, Chip, Head, Row } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { SubjectIcon } from '../kit/Thing';
import { DiaryList, type Entry } from '../shared/DiaryList';
import { OwnDetails } from '../shared/OwnDetails';
import { isActive, longName, shortName } from '../shared/people';
import { TEACHERS, useClasses, useSubjects, useTeachers } from './data';
import { looseClasses, plan } from './subject-rules';
import { phoneOf, phoneOk } from './teacher-file-rules';
import { Teaching } from './TeacherWindows';
import { TAUGHT } from './teacher-work';
import '../shared/office.css';

const LIST = '/admin/teachers', BACK: [string, string] = [LIST, 'Teachers'], needed = (what: string) => (t: string) => (t ? '' : `Write the ${what}.`);

function Diary({ id }: { id: string }) {
  const { data, isError, refetch } = useData<Entry[]>(`/api/admin/teacher-work-diary?teacherId=${id}&limit=100`);
  return (
    <Card>
      <Head title="Work diary" note="What was written about the work of each day." />
      {!data ? (isError ? <Failed what="The diary" onRetry={() => void refetch()} /> : <Loading rows={3} label="Loading the diary" />)
        : data.length ? <DiaryList rows={data} /> : <Empty picture="books" title="Nothing written yet"
          text="Entries show here as soon as the teacher writes them." />}
    </Card>
  );
}

export default function Teacher() {
  const { id = '' } = useParams<{ id: string }>(), t = useTeachers(), c = useClasses(), s = useSubjects(), [open, setOpen] = useState(false),
    [, go] = useLocation();
  const on = useSave<{ isActive: boolean }>('PUT', `${TEACHERS}/${id}`, TAUGHT), gone = useSave<void>('DELETE', `${TEACHERS}/${id}`, TAUGHT);
  const x = t.teachers?.find((y) => y._id === id);
  if (!x || !c.classes || !s.subjects) {
    const failed = t.failed || c.failed || s.failed;
    return (
      <Sheet title="Teacher" back={BACK}><Card>
        {failed ? <Failed what="The teacher" onRetry={() => { t.retry(); c.retry(); s.retry(); }} /> : t.teachers && !x
          ? <Empty picture="people" title="This teacher is not here" text="They may have been deleted." />
          : <Loading rows={5} label="Loading the teacher" />}
      </Card></Sheet>
    );
  }
  const classes = c.classes, { subjects } = s, has = plan(x, subjects), loose = looseClasses(x, classes), active = isActive(x),
    taught = subjects.filter((y) => has[y._id]);
  return (
    <Sheet title={x.fullName} note={x.department} back={BACK} actions={!active && <Chip tone="warn">Switched off</Chip>}>
      <Card>
        <Head title="Subjects and classes" note="The students of these classes are the students of this teacher."><Button look="plain"
          onClick={() => setOpen(true)}>Change</Button></Head>
        {taught.length ? <Boxes>{taught.map((y) => {
          const mine = classes.filter((k) => has[y._id].includes(k.id));
          return <Row key={y._id} lead={<SubjectIcon name={y.title} />} title={y.title}
            note={mine.length ? mine.map((k, i) => <span key={k.id}>{i > 0 && ', '}<Link href={`/admin/classes/${k.id}`}
              className="link">{shortName(k)}</Link></span>) : undefined}>
            {!mine.length && <Chip tone="warn">No class</Chip>}</Row>;
        })}</Boxes> : <Empty picture="books" title="No subjects yet" text="Choose what this teacher teaches, and in which classes." />}
        {loose.length > 0 && <p className="soft points">Also has {loose.map(longName).join(', ')}, but for no subject.</p>}
      </Card>
      <OwnDetails title="Details" method="PUT" path={`${TEACHERS}/${id}`} refresh={TAUGHT} fields={[
        { name: 'fullName', label: 'Name', value: x.fullName, wrong: needed('name') },
        { name: 'phone', label: 'Phone', value: x.phone ?? '', type: 'tel', clean: phoneOf,
          wrong: (v) => (phoneOk(v) ? '' : 'A phone number with 10 to 15 digits.') },
        { name: 'department', label: 'Department', value: x.department ?? '', wrong: needed('department') },
        { name: 'qualifications', label: 'Qualifications', value: x.qualifications ?? '' },
      ]} more={[['Email', x.email]]} />
      <Card>
        <Head title="Account" note="A forgotten password: write to AsliLearn. The school cannot set a new one for a teacher." />
        <div className="two">
          {active ? <Sure safe trigger={<Button look="plain">Switch off</Button>} title={`Switch off ${x.fullName}?`}
            note="They cannot sign in until you switch them on again. Everything is kept."
            yes="Switch off" busy={on.busy} run={(done) => on.run({ isActive: false }, `${x.fullName} is switched off`, done)} />
            : <Button look="plain" busy={on.busy} onClick={() => on.run({ isActive: true }, `${x.fullName} can sign in again`)}>Switch on</Button>}
          <Sure trigger={<Button look="quiet">Delete for ever</Button>} title={`Delete ${x.fullName} for ever?`} yes="Delete for ever" busy={gone.busy}
            note={`Nobody can bring a deleted teacher back.${active ? ' If they may return, switch the account off instead.' : ''}`}
            run={(done) => gone.run(undefined, `${x.fullName} is deleted`, () => { done(); go(LIST, { replace: true }); })} />
        </div>
      </Card>
      <Diary id={id} />
      {open && <Teaching teacher={x} subjects={subjects} classes={classes} close={() => setOpen(false)} />}
    </Sheet>
  );
}
