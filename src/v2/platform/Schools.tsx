import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'wouter';
import { Sheet } from '../frame/Frame';
import { Avatar, buttonClass, Card, Chip, Stats } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox, Segment } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { fileUrl } from '../shared/files';
import { useTyped } from '../shared/address';
import { isActive, nameOf, useBoards, useSchools, type School } from './data';
import { find, stateName } from './school-rules';
import '../shared/office.css';

const total = (list: School[], of: (s: School) => number | undefined) => list.reduce((n, s) => n + (of(s) ?? 0), 0).toLocaleString('en-IN');
/** 114 of 200, or only 114 when nothing was agreed. */
export const seats = (used = 0, agreed = 0) => (agreed ? `${used} of ${agreed}` : `${used}`);
export const overSeats = (s: School) => Boolean((s.licensedStudents && (s.stats?.students ?? 0) > s.licensedStudents) || (s.licensedTeachers && (s.stats?.teachers ?? 0) > s.licensedTeachers));

export default function Schools() {
  const { data, isError, refetch } = useSchools(), boards = useBoards(), [typed, setTyped] = useTyped(), [which, setWhich] = useState<'on' | 'off'>('on');
  const list = data ?? [], on = list.filter(isActive), shown = find(which === 'on' ? on : list.filter((s) => !isActive(s)), typed, boards.nameOf);
  return (
    <Sheet note="Every school, its administrator and its seats." actions={<Link href="/super-admin/schools/new" className={buttonClass()}><Plus aria-hidden="true" />Add a school</Link>}>
      {!data ? <Card>{isError ? <Failed what="The schools" onRetry={() => void refetch()} /> : <Loading rows={8} label="Loading the schools" />}</Card> : <>
        <Stats items={[
          { value: `${on.length}`, title: 'Schools', note: list.length > on.length ? `${list.length - on.length} switched off` : 'All of them are active', picture: 'people' },
          { value: total(on, (s) => s.stats?.students), title: 'Students', note: `${total(on, (s) => s.licensedStudents)} seats agreed`, picture: 'learn' },
          { value: total(on, (s) => s.stats?.teachers), title: 'Teachers', note: `${total(on, (s) => s.licensedTeachers)} seats agreed`, picture: 'notebook' },
        ]} />
        <Card>
          <div className="find-line"><SearchBox label="Name, person, email, city or board" value={typed} onChange={setTyped} /><Segment label="Which schools" options={[{ value: 'on', label: 'Active' }, { value: 'off', label: 'Switched off' }]} value={which} onChange={setWhich} /></div>
          <DataTable<School> key={which} label="Schools" rows={shown} rowKey={(s) => s.id} empty={<Empty picture="people" title={typed ? 'No school fits' : which === 'on' ? 'No schools yet' : 'No school is switched off'} text={typed ? 'Try fewer or shorter words.' : which === 'on' ? 'Add the first school. Its administrator can sign in at once.' : 'A school you switch off waits here, with all its data.'} />}
            columns={[
              { key: 'name', head: 'School', sort: nameOf, cell: (s) => <Link href={`/super-admin/schools/${s.id}`} className="person"><Avatar name={nameOf(s)} photo={fileUrl(s.schoolLogo)} /><span><b>{nameOf(s)}</b><small>{s.email}</small></span></Link> },
              { key: 'place', head: 'Place', wideOnly: true, sort: (s) => s.schoolDetails?.city || stateName(s.state), cell: (s) => [s.schoolDetails?.city, stateName(s.state) || s.state].filter((v, i, a) => v && a.indexOf(v) === i).join(', ') || '–' },
              { key: 'board', head: 'Board', wideOnly: true, sort: (s) => boards.nameOf(s.curriculumBoard), cell: (s) => <>{boards.nameOf(s.curriculumBoard) || '–'}{s.isAsliPrepExclusive && <> <Chip>Asli Prep</Chip></>}</> },
              { key: 'students', head: 'Students', sort: (s) => s.stats?.students, cell: (s) => seats(s.stats?.students, s.licensedStudents) },
              { key: 'teachers', head: 'Teachers', sort: (s) => s.stats?.teachers, cell: (s) => seats(s.stats?.teachers, s.licensedTeachers) },
              { key: 'state', head: 'Seats', wideOnly: true, sort: (s) => (overSeats(s) ? 0 : 1), cell: (s) => (overSeats(s) ? <Chip tone="warn">Over the limit</Chip> : <Chip tone="ok">Enough</Chip>) },
            ]} />
        </Card>
      </>}
    </Sheet>
  );
}
