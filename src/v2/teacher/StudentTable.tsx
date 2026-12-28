import { DataTable, type Column } from '../kit/DataTable';
import { Empty } from '../kit/States';
import { LastSeen } from '../shared/LastSeen';
import { Person } from './Person';
import { shortName, type Pupil } from './rules';

/** Students with the way to their page. `more`: columns of the page it stands on. */
export function StudentTable({ rows, withClass, more = [] }: { rows: Pupil[]; withClass?: boolean; more?: Column<Pupil>[] }) {
  return (
    <DataTable<Pupil>
      label="Students" rows={rows} rowKey={(p) => p._id}
      empty={<Empty picture="people" title="No student fits" text="Try another name, class or filter." />}
      columns={[
        { key: 'name', head: 'Student', sort: (p) => p.fullName, cell: (p) => <Person of={p} note={p.email} /> },
        ...(withClass ? [{
          key: 'class', head: 'Class', sort: (p: Pupil) => shortName(p.assignedClass ?? {}), cell: (p: Pupil) => shortName(p.assignedClass ?? {}) || '–',
        }] : []),
        ...more,
        { key: 'seen', head: 'Last sign-in', sort: (p) => p.lastLogin, cell: (p) => <LastSeen of={p} /> },
      ]}
    />
  );
}
