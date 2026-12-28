import { useParams } from 'wouter';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Card, Chip } from '../kit/basics';
import { Failed, Loading } from '../kit/States';
import { Facts } from '../shared/Facts';
import type { Digest } from '../shared/report';
import { ReportBody } from '../shared/ReportBody';
import { useDays } from '../shared/Days';
import { dayWords } from '../lib/dates';
import { classOf } from './Students';
import '../shared/office.css';

type Detail = { profile: { fullName: string; email: string; classNumber?: string; section?: string; board?: string; schoolName?: string; isActive: boolean; lastLogin: string | null; joinedAt: string | null }; activity: NonNullable<Digest['metrics']> };

/** What one student did, in the same groups as their own weekly report. */
export default function StudentNumbers() {
  const { id = '' } = useParams<{ id: string }>(), [days, choice] = useDays([7, 30, 90, 365]), { data, isError, refetch } = useData<Detail>(`/api/super-admin/students/${id}/activity?days=${days}`, { placeholderData: (old) => old }), p = data?.profile;
  return (
    <Sheet title={p?.fullName ?? 'Student'} note={p?.email} back={['/super-admin/analytics/students', 'All students']} actions={p && !p.isActive && <Chip tone="warn">Switched off</Chip>}>
      <div className="two">{choice}</div>
      {!data || !p ? <Card>{isError ? <Failed what="This student" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the numbers" />}</Card> : <>
        <Card><Facts items={[['Class', classOf(p)], ['School', p.schoolName || 'Own account'], ['Board', p.board], ['Joined', dayWords(p.joinedAt)], ['Last sign-in', dayWords(p.lastLogin) || 'Never']]} /></Card>
        <Card><ReportBody m={data.activity} role="student" /></Card>
      </>}
    </Sheet>
  );
}
