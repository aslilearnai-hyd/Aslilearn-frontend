import { useParams } from 'wouter';
import { SchoolWeek } from '../shared/SchoolWeek';
import { REPORTS } from './SchoolReports';

/** One school in one week, opened from the list of schools. */
export default function SchoolReport() {
  const { id = '' } = useParams<{ id: string }>();
  return <SchoolWeek path={`${REPORTS}/${id}`} title={(school) => school ?? 'School'} back={(week) => [`/super-admin/impact?week=${week}`, 'All schools']} />;
}
