import { Link, useParams } from 'wouter';
import { Sheet } from '../frame/Frame';
import { buttonClass } from '../kit/basics';
import { nameOf, useSchools } from './data';
import { useDays } from '../shared/Days';
import { Usage } from './Usage';
import '../shared/office.css';

/** Who uses the app in one school. */
export default function SchoolUsage() {
  const { id = '' } = useParams<{ id: string }>(), school = useSchools().data?.find((s) => s.id === id), [days, choice] = useDays();
  return (
    <Sheet title={school ? nameOf(school) : 'School'} note="Who uses the app, and how." back={['/super-admin/analytics', 'All schools']} actions={<><Link className={buttonClass('plain')} href={`/super-admin/impact/${id}`}>Weekly report</Link><Link className={buttonClass('plain')} href={`/super-admin/analytics/exams?school=${id}`}>Exams</Link></>}>
      <div className="two">{choice}</div>
      <Usage school={id} days={days} />
    </Sheet>
  );
}
