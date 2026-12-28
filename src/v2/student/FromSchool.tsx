import { format } from 'date-fns';
import { Download } from 'lucide-react';
import { Link } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { download } from '../data/download';
import { Avatar, Button, Card, Chip, Head, Row } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { useRemarks, useReports } from './data';
import type { RiskReport } from './rules';
import { dayWords } from '../lib/dates';

const FIRST = 5;
/** `all`: every remark, on the page that Home leads to. */
export function Remarks({ all }: { all?: boolean }) {
  const { data, isPending, isError, refetch } = useRemarks();
  return (
    <Card>
      <Head title="Teacher remarks">{!all && (data?.length ?? 0) > FIRST && <Link href="/student/teachers-report" className="link">See all {data!.length}</Link>}</Head>
      {isPending ? <Loading label="Loading remarks" /> : isError ? <Failed what="Your remarks" onRetry={() => void refetch()} />
        : !data.length ? <Empty picture="chat" title="No remarks yet" text="When a teacher writes something about your work, you read it here." />
        : <ul>{(all ? data : data.slice(0, FIRST)).map((r) => (
          <Row key={r._id} lead={<Avatar name={r.teacherId?.fullName ?? 'Teacher'} />} title={r.remark} note={[r.teacherId?.fullName ?? 'Teacher', r.subject?.name, format(new Date(r.createdAt), 'd MMM')].filter(Boolean).join(', ')}>
            <Chip tone={r.isPositive ? 'ok' : 'warn'}>{r.isPositive ? 'Well done' : 'To improve'}</Chip>
          </Row>
        ))}</ul>}
    </Card>
  );
}

/** Shows only when the school has sent one. */
export function RiskReports() {
  const { toast } = useToast();
  const { data, refetch } = useReports();
  if (!data?.length) return null;
  const save = (r: RiskReport) => download(`/api/student/risk-analysis-reports/${r._id}/download`, r.pdfFilename || 'performance-report.pdf')
    .then(() => refetch()) // the download marks it as read
    .catch((e: Error) => toast({ title: 'Report not saved', description: e.message, variant: 'destructive' }));
  return (
    <Card>
      <Head title="Performance reports" note="Made from your exam marks and sent by your school" />
      <ul>{data.map((r) => (
        <Row key={r._id} lead={<Thing name="chart" />} title="Performance report" note={`${r.adminId?.fullName ?? 'School office'}, ${dayWords(r.sentAt)}`}>
          {!r.isRead && <Chip>New</Chip>}<Button look="plain" small icon={Download} onClick={() => void save(r)}>Download PDF</Button>
        </Row>
      ))}</ul>
    </Card>
  );
}
