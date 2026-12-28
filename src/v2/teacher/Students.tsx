import { Sheet } from '../frame/Frame';
import { Card } from '../kit/basics';
import { SearchBox, Segment } from '../kit/Field';
import { Failed, Loading } from '../kit/States';
import { typedWords } from '../lib/text';
import { useTyped } from '../shared/address';
import { NoClass } from './Classes';
import { ClassPick, useFilters } from './ClassPick';
import { useClasses } from './data';
import { isQuiet } from './rules';
import { StudentTable } from './StudentTable';
import './teacher.css';
import '../shared/office.css';

export default function Students() {
  const [typed, setTyped] = useTyped(), { classes, pupils, failed, noPupils, retry } = useClasses(), { q, set, cls } = useFilters(classes);
  const show = q.get('show') === 'quiet' ? 'quiet' : 'all';
  const here = pupils?.filter((p) => !cls || p.assignedClass?._id === cls._id) ?? [], quiet = here.filter((p) => isQuiet(p)), words = typedWords(typed);
  const rows = (show === 'quiet' ? quiet : here).filter((p) => words.every((w) => `${p.fullName} ${p.email} ${p.phone ?? ''}`.toLowerCase().includes(w)));
  if (classes && !classes.length) return <Sheet><NoClass /></Sheet>;
  return (
    <Sheet note="Everybody in your classes.">
      <Card>
        {!pupils || !classes ? (failed || noPupils ? <Failed what="Your students" onRetry={retry} /> : <Loading rows={6} label="Loading your students" />) : <>
          <div className="find-line">
            <SearchBox label="Name, email or phone" value={typed} onChange={setTyped} />
            <ClassPick hideLabel classes={classes} value={cls} onChange={(v) => set('class', v)} />
            <Segment
              label="Which students" value={show} onChange={(v) => set('show', v === 'quiet' ? v : '')}
              options={[{ value: 'all', label: `All (${here.length})` }, { value: 'quiet', label: `Quiet for 7 days (${quiet.length})` }]}
            />
          </div>
          <StudentTable rows={rows} withClass more={[{ key: 'phone', head: 'Phone', wideOnly: true, cell: (p) => p.phone || '–' }]} />
        </>}
      </Card>
    </Sheet>
  );
}
