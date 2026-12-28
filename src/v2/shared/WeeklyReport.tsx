import { useState } from 'react';
import { Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { studentPreviewTiles, teacherPreviewTiles } from '@/lib/weekly-report-metrics';
import { useData } from '../data/api';
import { school, useUser } from '../data/session';
import { Button, Card, Head } from '../kit/basics';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { tidy } from '../lib/text';
import { ReportBody } from './ReportBody';
import type { Digest } from './report';

/** The weekly report of a student or a teacher: four numbers on the page, the rest in a window, all of it as PDF. */
export function WeeklyReport({ role }: { role: 'student' | 'teacher' }) {
  const user = useUser();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const { data, isPending, isError, refetch } = useData<Digest | null>(`/api/${role}/weekly-digest?build=1`);
  const m = data?.metrics ?? {};
  const short = (role === 'student' ? studentPreviewTiles(m) : teacherPreviewTiles(m)).slice(0, 4);

  async function save() {
    if (!data) return;
    setBusy(true);
    try {
      const { downloadWeeklyReportPdf } = await import('@/lib/weekly-report-pdf'); // big, so only when asked for
      const name = await downloadWeeklyReportPdf({ ...data, metrics: m, role, studentName: user.fullName, schoolName: school(user).name });
      toast({ title: 'Report saved', description: name });
    } catch {
      toast({ title: 'The PDF could not be made', description: 'Try again in a moment.', variant: 'destructive' });
    } finally { setBusy(false); }
  }
  const pdf = <Button look="plain" icon={Download} busy={busy} onClick={() => void save()}>Download PDF</Button>;

  return (
    <Card className="report">
      <Head title="Weekly report" note={data?.summary} />
      {isPending ? <Loading label="Loading your report" /> : isError ? <Failed what="Your report" onRetry={() => void refetch()} />
        : !data ? <Empty picture="chart" title="Your first report comes on Monday" text="It shows your study time, exams and practice of the week." /> : (
          <>
            <dl className="numbers">{short.map((t) => <div key={t.label}><dt>{t.label}</dt><dd>{t.value}</dd></div>)}</dl>
            {data.highlights?.length ? <ul className="points">{data.highlights.map((h) => <li key={h}>{tidy(h)}</li>)}</ul> : null}
            <div className="card-actions"><Button look="plain" onClick={() => setOpen(true)}>See all numbers</Button>{pdf}</div>
            <Window side open={open} onOpenChange={setOpen} title="Weekly report" note={data.summary} footer={pdf}>
              <ReportBody m={m} role={role} own />
            </Window>
          </>
        )}
    </Card>
  );
}
