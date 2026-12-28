import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Send } from 'lucide-react';
import { useParams } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { formatMarks, formatMarksPair } from '@/lib/format-marks';
import { api, ApiError } from '../data/api';
import { download } from '../data/download';
import { useSave } from '../data/save';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip, Head, Row } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Segment } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { dayWords } from '../lib/dates';
import { plural } from '../lib/text';
import { usePupils } from './data';
import '../shared/office.css';

type Level = 'high' | 'medium' | 'low';
type Report = {
  riskLevel: Level; riskScore: number; analysis: { trends: string; strengths: string[]; weaknesses: string[]; rootCauses: string[] };
  predictions: { nextExamPrediction?: number; nextExamPredictionMarks: { obtained: number; total: number } | null; trend: string };
  interventions: { priority: Level; action: string; reasoning: string; expectedImpact: string }[];
  subjectBreakdown: Record<string, { performance: string; trend: string; recommendation: string }>;
  examResults: { examResultId: string; examTitle: string; completedAt: string; obtainedMarks: number; totalMarks: number;
    subjects?: { subject: string; marks: number }[] }[];
};
const TIMES = [{ value: '30days', label: '30 days' }, { value: '90days', label: '90 days' }, { value: 'all', label: 'All' }],
  TONE = { high: 'bad', medium: 'warn', low: 'ok' } as const, RISK = { high: 'High risk', medium: 'Medium risk', low: 'Low risk' },
  WHEN = { high: 'Do first', medium: 'Then', low: 'Later' }, WAY: Record<string,
    string> = { improving: 'Getting better', declining: 'Going down', stable: 'Stays the same' },
  LEVEL: Record<string, { words: string; tone: 'ok' | 'info' | 'warn' }> = { strong: { words: 'Strong', tone: 'ok' },
    average: { words: 'Fair', tone: 'info' }, weak: { words: 'Weak', tone: 'warn' } };
const SEND = '/api/admin/ai/student-risk-analysis';

const Points = ({ title, points, none }: { title: string; points: string[]; none: string }) => (
  <Card><Head title={title} />{points.length ? <ul className="points-list">{points.map((t) => <li key={t}>{t}</li>)}</ul>
    : <p className="soft">{none}</p>}</Card>
);

/** What the marks of one student say. The server works it out with fixed rules; nothing is kept until it is sent. */
export default function StudentReport() {
  const { id = '' } = useParams<{ id: string }>(), { pupils, failed, retry } = usePupils(), p = pupils?.find((x) => x._id === id),
    [time, setTime] = useState('90days'),
    [last, setSent] = useState<{ time: string; reportId: string; filename: string }>(), [saving, setSaving] = useState(false), { toast } = useToast();
  const { data: r, error, refetch } = useQuery({ queryKey: ['v2', `${SEND}/${id}/${time}`], retry: false, enabled: Boolean(p),
    queryFn: async ({ signal }) => (await api<{ data: Report }>(SEND, { method: 'POST', body: { studentId: id, timeRange: time }, signal })).data });
  const send = useSave<object, { data: { reportId: string; filename: string } }>('POST', `${SEND}/download-send`, ['/api/admin/risk-summary']);
  const sent = last?.time === time ? last : undefined; // the report on the screen, not the one of another time
  const name = p?.fullName ?? 'the student', back: [string, string] = [`/admin/students/${id}`, p?.fullName ?? 'Student'];
  const pdf = async () => {
    setSaving(true);
    await download(`/api/admin/reports/download/${sent!.reportId}`, sent!.filename)
      .catch((e: Error) => toast({ title: 'The PDF was not saved', description: e.message, variant: 'destructive' }));
    setSaving(false);
  };
  return (
    <Sheet title="Report" note={`What the exams of ${name} say. It is worked out from the marks with fixed rules.`} back={back}
      actions={r && <Sure safe trigger={<Button icon={Send} look={sent ? 'plain' : 'main'}>{sent ? 'Send again' : 'Send to the student'}</Button>}
        title={`Send this report to ${name}?`} note={`They find it as a PDF under their reports.${sent ? ' They get a second one: the first stays.' : ''}`}
        yes="Send" busy={send.busy} run={(done) => send.run({ studentId: id, analysisData: r }, 'The report is sent',
          (a) => { setSent({ time, ...a.data }); done(); })} />}>
      <Card>
        <Head title="Which exams"><Segment label="Which exams" options={TIMES} value={time} onChange={setTime} /></Head>
        {sent && <p className="found" role="status"><b>Sent to {name}.</b> <Button look="plain" small icon={Download} busy={saving}
          onClick={() => void pdf()}>Save the PDF</Button></p>}
        {pupils && !p ? <Empty picture="people" title="This student is not here"
          text="They may have been removed. AsliLearn can bring a removed student back." />
          : !r ? (!error && !failed ? <Loading rows={5} label="Working out the report" /> : error instanceof ApiError && error.status === 400
          ? <Empty picture="chart" title="Not enough marks yet"
            text="No exam was written in this time. Choose a longer time, or come back after the next exam." />
          : <Failed what="The report" onRetry={() => (failed ? retry() : void refetch())} />) : <>
          <div className="two found"><Chip tone={TONE[r.riskLevel]}>{RISK[r.riskLevel]}, {Math.round(r.riskScore * 100)}%</Chip>
            <b>{WAY[r.predictions.trend] ?? ''}</b></div>
          <dl className="numbers">
            <div><dt>Exams in this time</dt><dd>{r.examResults.length}</dd></div>
            <div><dt>Next exam, a guess</dt><dd>{formatMarksPair(r.predictions.nextExamPredictionMarks) ??
              `${r.predictions.nextExamPrediction ?? 0}%`}</dd></div>
          </dl>
          <p className="found">{r.analysis.trends}</p>
        </>}
      </Card>
      {r && <>
        <div className="side-by-side">
          <Points title="What goes well" points={r.analysis.strengths} none="Nothing stands out yet." />
          <Points title="What needs work" points={[...r.analysis.weaknesses, ...r.analysis.rootCauses]} none="Nothing stands out." />
        </div>
        <Card><Head title="What to do" /><ul>{r.interventions.map((x) => <Row key={x.action} title={x.action} note={`${x.reasoning} ${x.expectedImpact}`}>
          <Chip tone={x.priority === 'high' ? 'bad' : x.priority === 'medium' ? 'warn' : 'info'}>{WHEN[x.priority]}</Chip></Row>)}</ul></Card>
        <Card><Head title="Subjects" /><ul>{Object.entries(r.subjectBreakdown).map(([subject, s]) => { const l = LEVEL[s.performance] ?? LEVEL.average; return (
          <Row key={subject} title={subject} note={[WAY[s.trend], s.recommendation].filter(Boolean).join('. ')}><Chip tone={l.tone}>{l.words}</Chip></Row>);
            })}</ul></Card>
        <Card><Head title="Exams" note={plural(r.examResults.length, 'try', 'tries')} />
          <DataTable label="Exams" rows={[...r.examResults].reverse()} rowKey={(x) => x.examResultId}
            empty={<Empty picture="notebook" title="No exams" text="" />} columns={[
            { key: 'exam', head: 'Exam', sort: (x) => x.examTitle, cell: (x) => <span className="person"><span><b>{x.examTitle}</b>
              {(x.subjects?.length ?? 0) > 1 && <small>{x.subjects!.map((s) => `${s.subject} ${s.marks}`).join(', ')}</small>}</span></span> },
            { key: 'day', head: 'Day', sort: (x) => x.completedAt, cell: (x) => dayWords(x.completedAt) },
            { key: 'marks', head: 'Marks', sort: (x) => x.obtainedMarks / (x.totalMarks || 1),
              cell: (x) => formatMarks(x.obtainedMarks, x.totalMarks) ?? x.obtainedMarks },
          ]} /></Card>
      </>}
    </Sheet>
  );
}
