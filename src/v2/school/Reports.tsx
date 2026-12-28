import { useReach } from '../frame/reach';
import { SchoolWeek } from '../shared/SchoolWeek';

const student = (id: string) => `/admin/students/${id}`;
/** What the students and teachers of the own school did in one week. */
export default function Reports() {
  return <SchoolWeek path="/api/admin/impact-report" student={useReach()('/admin/students') ? student : undefined} />;
}
