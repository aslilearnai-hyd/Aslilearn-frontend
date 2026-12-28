import { useState } from 'react';
import { FileUp, Plus } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { Sheet } from '../frame/Frame';
import { Avatar, Button, Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox, Segment } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { plural, typedWords } from '../lib/text';
import { ChosenBar, Tick, useChosen } from '../shared/Chosen';
import { useAddress, useTyped } from '../shared/address';
import { isActive, shortName } from '../shared/people';
import { useClasses, useStats, useSubjects, useTeachers } from './data';
import { DoMany } from './DoMany';
import { withoutClass, type Teacher } from './rules';
import { namesOf } from './subject-rules';
import { AddTeacher, TeachersFile } from './TeacherWindows';
import { removeTeacher, TAUGHT } from './teacher-work';
import '../shared/office.css';

const SHOW = { all: 'All', free: 'Without a class', off: 'Switched off' };
export default function Teachers() {
  const t = useTeachers(), c = useClasses(), s = useSubjects(), stats = useStats().data, { q, set } = useAddress(), [typed, setTyped] = useTyped(),
    [, go] = useLocation();
  const chosen = useChosen(t.teachers ?? [], (x) => x._id), [open, setOpen] = useState<'add' | 'file' | 'delete'>(), close = () => setOpen(undefined);
  if (!t.teachers || !c.classes || !s.subjects) {
    return <Sheet><Card>{t.failed || c.failed || s.failed
      ? <Failed what="The teachers" onRetry={() => { t.retry(); c.retry(); s.retry(); }} />
        : <Loading rows={8} label="Loading the teachers" />}</Card></Sheet>;
  }
  const { teachers } = t, classes = c.classes, { subjects } = s, words = typedWords(typed),
    seats = stats && stats.licensedTeachers > 0 ? Math.max(0, stats.licensedTeachers - teachers.length) : undefined;
  const taught = (x: Teacher) => namesOf(x.subjects, subjects).join(', '),
    inClasses = (x: Teacher) => classes.filter((k) => k.teachers.some((y) => y.id === x._id)).map(shortName).join(', ');
  const free = withoutClass(teachers, classes), FITS = { all: () => true, free: (x: Teacher) => free.includes(x), off: (x: Teacher) => !isActive(x) },
    { picked } = chosen;
  const show = (Object.keys(SHOW) as (keyof typeof SHOW)[]).find((x) => x === q.get('show')) ?? 'all';
  const rows = teachers.filter((x) => FITS[show](x) && words.every((w) => `${x.fullName} ${x.email} ${x.phone ?? ''} ${taught(x)}`.toLowerCase().includes(w)));
  return (
    <Sheet note={[plural(teachers.length, 'teacher'), seats !== undefined && plural(seats, 'free seat')].filter(Boolean).join(', ')}
      actions={<><Button look="plain" icon={FileUp} onClick={() => setOpen('file')}>From a file</Button><Button icon={Plus}
        onClick={() => setOpen('add')}>Add a teacher</Button></>}>
      <Card>
        <div className="find-line"><SearchBox label="Name, email, phone or subject" value={typed} onChange={setTyped} />
          <Segment label="Which teachers" value={show} onChange={(v) => set('show', v === 'all' ? '' : v)}
            options={(Object.keys(SHOW) as (keyof typeof SHOW)[]).map((value) =>
              ({ value, label: `${SHOW[value]} (${teachers.filter(FITS[value]).length})` }))} /></div>
        <ChosenBar of={chosen} rows={rows}><Button look="plain" small onClick={() => setOpen('delete')}>Delete</Button></ChosenBar>
        <DataTable<Teacher> label="Teachers" rows={rows} rowKey={(x) => x._id}
          empty={teachers.length ? <Empty picture="people" title="No teacher fits" text="Try another name or subject." />
          : <Empty picture="people" title="No teachers yet" text="Add them one by one, or all at once from a file." />} columns={[
          { key: 'name', head: 'Teacher', sort: (x) => x.fullName, cell: (x) => <span className="person">
            <Tick of={chosen} row={x} name={x.fullName} />
            <Link href={`/admin/teachers/${x._id}`} className="person"><Avatar
              name={x.fullName} /><span><b>{x.fullName}</b><small>{x.email}</small></span></Link></span> },
          { key: 'subjects', head: 'Subjects', cell: (x) => taught(x) || <Chip tone="warn">No subject</Chip> },
          { key: 'classes', head: 'Classes', cell: (x) => inClasses(x) || <Chip tone="warn">No class</Chip> },
          { key: 'phone', head: 'Phone', wideOnly: true, cell: (x) => x.phone || '–' },
          { key: 'state', head: 'Account', sort: (x) => (isActive(x) ? 1 : 0), cell: (x) => (isActive(x) ? 'Active' : <Chip>Switched off</Chip>) },
        ]} />
      </Card>
      {open === 'add' && <AddTeacher subjects={subjects} close={close} then={(id) => go(`/admin/teachers/${id}`)} />}
      {open === 'file' && <TeachersFile here={teachers} subjects={subjects} free={seats} close={close} />}
      {open === 'delete' && <DoMany danger title={`Delete ${plural(picked.length, 'teacher')} for ever?`} yes="Delete for ever" items={picked}
        name={(x) => x.fullName} work={(x) => removeTeacher(x._id)}
        note="Nobody can bring a deleted teacher back. To only stop the sign-in, open the teacher and switch the account off." refresh={TAUGHT}
          said={(n) => `${plural(n, 'teacher')} deleted`}
        close={close} onDone={chosen.drop}><p>{picked.map((x) => x.fullName).join(', ')}</p></DoMany>}
    </Sheet>
  );
}
