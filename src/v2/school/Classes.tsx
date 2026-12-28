import { useState } from 'react';
import { ArrowUp, Plus } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox, Segment } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { typedWords } from '../lib/text';
import { useAddress, useTyped } from '../shared/address';
import { longName } from '../shared/people';
import { ClassWindow } from './ClassWindow';
import { useClasses, usePupils, useSubjects, useTeachers } from './data';
import { AfterPromotion, Promote } from './Promote';
import { canMove } from './promote-rules';
import { byClass, isFinished, type ClassRow, type Pupil, type Teacher } from './rules';
import { namesOf, untaught, type Subject } from './subject-rules';
import { useNewYear } from './useNewYear';
import '../shared/office.css';

const SHOW = { all: 'All', bare: 'Without subjects', untaught: 'A subject without a teacher' };

export default function Classes() {
  const c = useClasses(), p = usePupils(), t = useTeachers(), s = useSubjects(), all = [c, p, t, s];
  if (!c.classes || !p.pupils || !t.teachers || !s.subjects) {
    return <Sheet><Card>{all.some((x) => x.failed) ? <Failed what="The classes" onRetry={() => all.forEach((x) => x.retry())} />
      : <Loading rows={6} label="Loading the classes" />}</Card></Sheet>;
  }
  return <Lists classes={c.classes} pupils={p.pupils} teachers={t.teachers} subjects={s.subjects} />;
}

function Lists({ classes, pupils, teachers, subjects }: { classes: ClassRow[]; pupils: Pupil[]; teachers: Teacher[]; subjects: Subject[] }) {
  const [open, setOpen] = useState<'add' | 'up'>(), year = useNewYear(classes), [, go] = useLocation(), { q, set } = useAddress(),
    [typed, setTyped] = useTyped();
  const { of } = byClass(pupils, classes), openIn = (c: ClassRow) => (isFinished(c) ? [] : untaught(c, subjects, teachers)), words = typedWords(typed);
  const FITS = { all: () => true, bare: (c: ClassRow) => !isFinished(c) && !c.assignedSubjects.length, untaught: (c: ClassRow) => openIn(c).length > 0 };
  const show = (Object.keys(SHOW) as (keyof typeof SHOW)[]).find((x) => x === q.get('show')) ?? 'all', began = year.moved.length > 0;
  const rows = classes.filter((c) => FITS[show](c) && words.every((w) =>
    `${longName(c)} ${c.teachers.map((x) => x.name).join(' ')}`.toLowerCase().includes(w)));
  return (
    <Sheet note="Each class with its students, subjects and teachers." actions={<>
      {!began && classes.some(canMove) && <Button look="plain" icon={ArrowUp} onClick={() => setOpen('up')}>New school year</Button>}
      <Button icon={Plus} onClick={() => setOpen('add')}>Add a class</Button></>}>
      {began && <AfterPromotion classes={classes} subjects={subjects} year={year} goOn={() => setOpen('up')} />}
      <Card>
        {classes.length > 0 && <div className="find-line">
          <SearchBox label="Class or teacher" value={typed} onChange={setTyped} />
          <Segment label="Which classes" value={show} onChange={(v) => set('show', v === 'all' ? '' : v)}
            options={(Object.keys(SHOW) as (keyof typeof SHOW)[]).map((value) =>
              ({ value, label: `${SHOW[value]} (${classes.filter(FITS[value]).length})` }))} />
        </div>}
        <DataTable<ClassRow> key={show} label="Classes" step={40} rows={rows} rowKey={(c) => c.id}
          empty={classes.length ? <Empty picture="home" title="No class fits" text="Try another word or filter." />
          : <Empty picture="home" title="No classes yet" text="Add the first class. Then choose its subjects and put students in it." />} columns={[
          { key: 'name', head: 'Class', sort: longName, cell: (c) => <Link href={`/admin/classes/${c.id}`} className="person"><Thing
            name="home" /><span><b>{longName(c)}</b></span></Link> },
          { key: 'students', head: 'Students', sort: (c) => of.get(c.id)!.length, cell: (c) => of.get(c.id)!.length },
          { key: 'subjects', head: 'Subjects', cell: (c) => namesOf(c.assignedSubjects, subjects).join(', ')
            || (isFinished(c) ? '–' : <Chip tone="warn">No subjects</Chip>) },
          { key: 'teachers', head: 'Teachers', cell: (c) => <span className="two">{c.teachers.map((x) => x.name).join(', ') || (!openIn(c).length && '–')}
            {openIn(c).length > 0 && <Chip tone="warn">Nobody for {namesOf(openIn(c), subjects).join(', ')}</Chip>}</span> },
        ]} />
      </Card>
      {open === 'add' && <ClassWindow classes={classes} teachers={teachers} close={() => setOpen(undefined)} then={(id) => go(`/admin/classes/${id}`)} />}
      {open === 'up' && <Promote classes={classes} teachers={teachers} of={of} year={year} close={() => setOpen(undefined)} />}
    </Sheet>
  );
}
