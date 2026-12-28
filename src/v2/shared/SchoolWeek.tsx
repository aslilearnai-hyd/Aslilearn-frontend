import { useState } from 'react';
import { format, parseISO } from 'date-fns';
import { Download } from 'lucide-react';
import { Link } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useData } from '../data/api';
import { download } from '../data/download';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip, Head, Meter } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Segment } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { classWords, plural, studyTime, tidy } from '../lib/text';
import { useWeek, WeekPick, weekWords } from './WeekPick';
import './office.css';

export type Report = { adminId: string; schoolName?: string; location?: string; generatedAt?: string; teachersIssued?: number; teachersLoggedIn?: number; studentsIssued?: number; studentsAccessed?: number; totalLearningSessions?: number; totalMinutesSpent?: number; aiExplanationsCount?: number; practiceAttempts?: number; videosWatchedCount?: number; examAttemptsCount?: number; homeworkSubmissions?: number; keyObservation?: string; topSubjects?: { subject: string; pct: number }[]; teachers?: { teacherId: string; name: string; email?: string; status: string; activeDays?: number; generationsCreated: number }[] };
type Pupil = { studentId: string; name: string; email?: string; classNumber?: string; accessed?: boolean; sessions?: number; minutes?: number; videosWatched?: number; examAttempts?: number; avgExamPct?: number; examTitles?: string[]; aiDoubts?: number; practiceAttempts?: number; homeworkSubmissions?: number };
type Whole = Report & { studentReports?: Pupil[]; dayBreakdown?: { date: string; sessions: number; minutes: number; students: number }[] };
const STATE: Record<string, { words: string; tone: 'ok' | 'info' | 'warn' }> = { active: { words: 'Active', tone: 'ok' }, occasional: { words: 'Now and then', tone: 'info' }, inactive: { words: 'Quiet', tone: 'warn' } };

/** The server counts the whole school each time: not again because somebody looks at another window. */
const ONCE = { staleTime: 5 * 60_000, refetchOnWindowFocus: false, refetchOnReconnect: false };

/** One school in one week: the numbers, every day, every student and teacher. `path` is where the server gives it; the PDF is one step below. */
export function SchoolWeek({ path, title, back, student }: { path: string; /** The page of a student, when this person has one. */ student?: (id: string) => string; title?: (school?: string) => string; back?: (week: string) => [string, string] }) {
  const week = useWeek(), { data: r, isError, refetch } = useData<Whole>(`${path}?weekStart=${week}`, ONCE), [who, setWho] = useState<'active' | 'all'>('active'), [busy, setBusy] = useState(false), { toast } = useToast();
  const pupils = r?.studentReports ?? [], active = pupils.filter((p) => p.accessed), days = r?.dayBreakdown ?? [], most = Math.max(1, ...days.map((d) => d.students));
  const pdf = async () => { setBusy(true); await download(`${path}/pdf?weekStart=${week}`, `report-${(r?.schoolName ?? 'school').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.pdf`).catch((e: Error) => toast({ title: 'The PDF could not be made', description: e.message, variant: 'destructive' })); setBusy(false); };
  return (
    <Sheet title={title?.(r?.schoolName)} note={`Report of ${weekWords(week)}`} back={back?.(week)} actions={<Button icon={Download} busy={busy} disabled={!r} onClick={() => void pdf()}>Save as PDF</Button>}>
      <Card><WeekPick />
        {!r ? (isError ? <Failed what="The report" onRetry={() => void refetch()} /> : <Loading rows={5} label="Counting" />) : <>
          {r.keyObservation && <p className="found">{tidy(r.keyObservation)}</p>}
          <dl className="numbers">{([['Students who came', `${r.studentsAccessed ?? 0} of ${r.studentsIssued ?? 0}`], ['Teachers who came', `${r.teachersLoggedIn ?? 0} of ${r.teachersIssued ?? 0}`], ['Things done', r.totalLearningSessions], ['Time', studyTime(r.totalMinutesSpent ?? 0)], ['Videos watched', r.videosWatchedCount], ['Exams written', r.examAttemptsCount], ['Help from the AI', r.aiExplanationsCount], ['Practice, quizzes and exams', r.practiceAttempts], ['Homework', r.homeworkSubmissions]] as [string, string | number | undefined][]).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{(value ?? 0).toLocaleString('en-IN')}</dd></div>)}</dl>
        </>}
      </Card>
      {r && <>
        <div className="side-by-side">
          {days.length > 0 && <Card><Head title="Study time, day by day" note={`${days.filter((d) => d.sessions).length} of ${plural(days.length, 'day')} with study time`} /><ul className="bars">{days.map((d) => <li key={d.date}><p><b>{format(parseISO(d.date), 'EEE d MMM')}</b><span>{plural(d.students, 'student')}</span></p><Meter value={(d.students / most) * 100} label={d.date} />{d.sessions > 0 && <small>{plural(d.sessions, 'session')}{d.minutes ? `, ${studyTime(d.minutes)}` : ''}</small>}</li>)}</ul></Card>}
          <Card><Head title="Subjects used most" />{r.topSubjects?.length ? <ul className="bars">{r.topSubjects.map((s) => <li key={s.subject}><p><b>{s.subject}</b><span>{s.pct}%</span></p><Meter value={s.pct} label={s.subject} /></li>)}</ul> : <p className="soft">No subject was used in these days.</p>}</Card>
        </div>
        <Card><Head title="Students"><Segment label="Which students" options={[{ value: 'active', label: `Active (${active.length})` }, { value: 'all', label: `All (${pupils.length})` }]} value={who} onChange={setWho} /></Head>
          <DataTable<Pupil> key={who} label="Students" rows={who === 'active' ? active : pupils} rowKey={(p) => p.studentId} empty={<Empty picture="people" title="No student in these days" text="Look at all students, or choose other days." />} columns={[
            { key: 'name', head: 'Student', sort: (p) => p.name, cell: (p) => <span className="person"><span><b>{student ? <Link href={student(p.studentId)}>{p.name}</Link> : p.name}</b><small>{[p.classNumber && classWords(p.classNumber), p.email].filter(Boolean).join(', ')}</small></span></span> },
            { key: 'time', head: 'Time', sort: (p) => p.minutes ?? 0, cell: (p) => (p.sessions ? `${studyTime(p.minutes ?? 0)}, ${plural(p.sessions, 'session')}` : '0') },
            { key: 'exams', head: 'Exams', sort: (p) => p.examAttempts ?? 0, cell: (p) => (p.examAttempts ? <span title={p.examTitles?.join('; ')}>{p.examAttempts}, {p.avgExamPct ?? 0}% on average</span> : '0') },
            { key: 'homework', head: 'Homework', sort: (p) => p.homeworkSubmissions ?? 0, cell: (p) => p.homeworkSubmissions ?? 0 }, { key: 'videos', head: 'Videos', wideOnly: true, sort: (p) => p.videosWatched ?? 0, cell: (p) => p.videosWatched ?? 0 },
            { key: 'practice', head: 'Practice', wideOnly: true, sort: (p) => p.practiceAttempts ?? 0, cell: (p) => p.practiceAttempts ?? 0 }, { key: 'ai', head: 'AI', wideOnly: true, sort: (p) => p.aiDoubts ?? 0, cell: (p) => p.aiDoubts ?? 0 }]} /></Card>
        <Card><Head title="Teachers" /><DataTable label="Teachers" rows={r.teachers ?? []} rowKey={(t) => t.teacherId} empty={<Empty picture="people" title="No teachers yet" text="They show here when the school has added them." />} columns={[
          { key: 'name', head: 'Teacher', sort: (t) => t.name, cell: (t) => <span className="person"><span><b>{t.name || 'Teacher'}</b><small>{t.email}</small></span></span> }, { key: 'state', head: 'In the last 14 days', sort: (t) => t.status, cell: (t) => { const s = STATE[t.status] ?? STATE.inactive; return <Chip tone={s.tone}>{s.words}</Chip>; } },
          { key: 'made', head: 'Made with AI', sort: (t) => t.generationsCreated, cell: (t) => t.generationsCreated }]} /></Card>
      </>}
    </Sheet>
  );
}
