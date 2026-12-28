import { useState } from 'react';
import { Download, FileUp, Plus } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { saveText } from '../data/download';
import { Sheet } from '../frame/Frame';
import { Avatar, Button, Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox, Segment } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { dayWords } from '../lib/dates';
import { csv, plural, typedWords } from '../lib/text';
import { ChosenBar, Tick, useChosen } from '../shared/Chosen';
import { LastSeen } from '../shared/LastSeen';
import { useAddress, useTyped } from '../shared/address';
import { isActive, isQuiet, shortName } from '../shared/people';
import { ClassSelect } from './ClassSelect';
import { useClasses, usePupils, useStats } from './data';
import { DoMany } from './DoMany';
import { byClass, type Pupil } from './rules';
import { AddStudent, MoveStudents, StudentsFile } from './StudentWindows';
import { MOVED, remove } from './student-work';
import '../shared/office.css';

const SHOW = { all: 'All', quiet: 'Quiet for 7 days', off: 'Switched off' },
  FITS = { all: () => true, quiet: (p: Pupil) => isQuiet(p), off: (p: Pupil) => !isActive(p) };
type Open = 'add' | 'file' | 'move' | 'remove';

export default function Students() {
  const { all, pupils, failed, retry } = usePupils(), c = useClasses(), stats = useStats().data, { q, set } = useAddress(), [typed, setTyped] = useTyped();
  const chosen = useChosen(pupils ?? [], (p) => p._id), [open, setOpen] = useState<Open>(), close = () => setOpen(undefined), { classes } = c,
    [, go] = useLocation();
  if (!all || !pupils || !classes) {
    return <Sheet><Card>{failed || c.failed ? <Failed what="The students" onRetry={() => { retry(); c.retry(); }} />
      : <Loading rows={8} label="Loading the students" />}</Card></Sheet>;
  }
  const { of, none } = byClass(pupils, classes), asked = q.get('class') ?? '', cls = asked === 'none' || of.has(asked) ? asked : '', words = typedWords(typed);
  const show = (Object.keys(SHOW) as (keyof typeof SHOW)[]).find((x) => x === q.get('show')) ?? 'all',
    here = cls === 'none' ? none : cls ? of.get(cls)! : pupils;
  const rows = here.filter((p) => FITS[show](p) && words.every((w) => `${p.fullName} ${p.email} ${p.phone ?? ''}`.toLowerCase().includes(w)));
  const nameOf = new Map(classes.map((x) => [x.id, shortName(x)])), at = (p: Pupil) => nameOf.get(p.assignedClass ?? '') ?? '';
  const { picked } = chosen;
  const free = stats && stats.licensedStudents > 0 ? Math.max(0, stats.licensedStudents - pupils.length) : undefined,
    filtered = Boolean(cls || words.length || show !== 'all');
  const asList = () => saveText(csv([['name', 'email', 'class', 'phone', 'state', 'last sign-in', 'added'],
    ...rows.map((p) => [p.fullName, p.email, at(p), p.phone, isActive(p) ? 'active' : 'switched off', dayWords(p.lastLogin, 'never'),
      dayWords(p.createdAt, '')])]), 'students.csv');
  return (
    <Sheet note={[plural(pupils.length, 'student'), free !== undefined && `${plural(free, 'free seat')}`].filter(Boolean).join(', ')}
      actions={<><Button look="plain" icon={FileUp} onClick={() => setOpen('file')}>From a file</Button><Button icon={Plus}
        onClick={() => setOpen('add')}>Add a student</Button></>}>
      <Card>
        <div className="find-line">
          <SearchBox label="Name, email or phone" value={typed} onChange={setTyped} />
          <ClassSelect hideLabel classes={classes} first={[{ value: '', label: 'All classes' }, { value: 'none', label: `Without a class (${none.length})` }]}
            value={cls}
            onChange={(v) => set('class', v)} />
          <Segment label="Which students" value={show} onChange={(v) => set('show', v === 'all' ? '' : v)}
            options={(Object.keys(SHOW) as (keyof typeof SHOW)[]).map((value) => ({ value, label: `${SHOW[value]} (${here.filter(FITS[value]).length})` }))} />
          <Button look="plain" icon={Download} disabled={!rows.length} onClick={asList}>Save as a list</Button>
        </div>
        <ChosenBar of={chosen} rows={rows} offer={filtered && rows.length > 1}>
          <Button look="plain" small onClick={() => setOpen('move')}>Move to a class</Button><Button look="plain" small
            onClick={() => setOpen('remove')}>Remove</Button>
        </ChosenBar>
        <DataTable<Pupil> key={`${cls}${show}`} label="Students" rows={rows} rowKey={(p) => p._id} empty={pupils.length
          ? <Empty picture="people" title="No student fits" text="Try another name, class or filter." />
          : <Empty picture="people" title="No students yet" text="Add them one by one, or all at once from a file." />} columns={[
          { key: 'name', head: 'Student', sort: (p) => p.fullName, cell: (p) => <span className="person">
            <Tick of={chosen} row={p} name={p.fullName} />
            <Link href={`/admin/students/${p._id}`} className="person"><Avatar
              name={p.fullName} /><span><b>{p.fullName}</b><small>{p.email}</small></span></Link></span> },
          { key: 'class', head: 'Class', sort: at, cell: (p) => at(p) || <Chip tone="warn">No class</Chip> },
          { key: 'phone', head: 'Phone', wideOnly: true, cell: (p) => p.phone || '–' },
          { key: 'seen', head: 'Last sign-in', sort: (p) => p.lastLogin,
            cell: (p) => <LastSeen of={p} /> },
        ]} />
      </Card>
      {open === 'add' && <AddStudent all={all} open={(id) => go(`/admin/students/${id}`)} classes={classes} classId={cls === 'none' ? '' : cls}
        close={close} />}
      {open === 'file' && <StudentsFile all={all} classes={classes} free={free} close={close} />}
      {open === 'move' && <MoveStudents pupils={picked} classes={classes} close={close} onDone={chosen.drop} />}
      {open === 'remove' && <DoMany danger title={`Remove ${plural(picked.length, 'student')}?`} yes="Remove" items={picked} name={(p) => p.fullName}
        work={(p) => remove(p._id)}
        note="They cannot sign in any more. Their results are kept, and AsliLearn can bring them back." refresh={MOVED}
          said={(n) => `${plural(n, 'student')} removed`} close={close}
        onDone={chosen.drop}>
        <p>{picked.map((p) => p.fullName).join(', ')}</p></DoMany>}
    </Sheet>
  );
}
