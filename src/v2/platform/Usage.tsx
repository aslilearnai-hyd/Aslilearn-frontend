import { useState } from 'react';
import { useData } from '../data/api';
import { Button, Card, Chip, Head, Meter, Row } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox, Segment } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { classWords, plural } from '../lib/text';
import { Facts } from '../shared/Facts';
import { toolNamed } from '../shared/tool-names';
import { dayWords } from '../lib/dates';

type Tool = { tool: string; uses: number; subjects: { subject: string }[] };
type Person = { id: string; name: string; email: string; classNumber?: string; lastLogin: string | null; active: boolean; minutes: number; timeLabel: string; sessions: number; activeDays: number; aiToolUses: number; tools: Tool[]; topTool: string; topSubject: string; vidyaQuestions: number; practiceQuestions?: number; videoMinutes?: number; videosWatched?: number; chaptersCompleted?: number; examAttempts?: number; avgExamPct?: number | null; homeworkSubmitted?: number; plan?: Plan; joinedAt?: string | null; trialEndsAt?: string | null; paidAmount?: number; phone?: string };
type Sum = { total: number; active: number; inactive: number; activePct: number; totalTimeLabel: string; avgMinutesPerActive: number; aiToolUses: number; vidyaQuestions: number; chaptersCompleted: number; videoTimeLabel: string; videosWatched: number; contentOpens: number; examAttempts: number; homeworkSubmitted: number; topTools: { tool: string; uses: number; users: number; topSubjects: { subject: string; uses: number }[] }[]; topSubjects: { subject: string; uses: number }[] };
type Plan = 'paid' | 'trial' | 'exceeded';
type Side = { summary: Sum; people: Person[] };
type Analysis = { school?: { name: string }; plans?: Record<Who, Record<Plan, { total: number; active: number; totalTimeLabel: string; revenueInr: number }>>; notes?: string[] } & Record<Who, Side>;
type Who = 'students' | 'teachers';
const PLANS: Record<Plan, { label: string; tone: 'ok' | 'info' | 'warn' }> = { paid: { label: 'Paid', tone: 'ok' }, trial: { label: 'Trial', tone: 'info' }, exceeded: { label: 'Trial is over', tone: 'warn' } };

function OnePerson({ p, close }: { p: Person; close: () => void }) {
  const inr = p.paidAmount ? `₹${p.paidAmount.toLocaleString('en-IN')}` : '';
  return (
    <Window open side onOpenChange={close} title={p.name} note={p.email}>
      <Facts items={[['Class', p.classNumber && classWords(p.classNumber)], ['Phone', p.phone], ['Joined', dayWords(p.joinedAt)], ['Trial ends', dayWords(p.trialEndsAt)], ['Paid', inr], ['Last sign-in', dayWords(p.lastLogin) || 'Never']]} />
      <section className="report-group"><h3>In these days</h3><dl className="numbers">{([['Time', p.timeLabel], ['Sessions', p.sessions], ['Active days', p.activeDays], ['Questions to Vidya', p.vidyaQuestions], ['Videos', p.videosWatched ?? 0], ...(p.examAttempts === undefined ? [] : [['Chapters', p.chaptersCompleted ?? 0], ['Practice questions', p.practiceQuestions ?? 0], ['Exams', p.examAttempts], ['Average in exams', p.avgExamPct == null ? 'None yet' : `${p.avgExamPct}%`], ['Homework', p.homeworkSubmitted ?? 0]])] as [string, string | number][]).map(([name, value]) => <div key={name}><dt>{name}</dt><dd>{value}</dd></div>)}</dl></section>
      <section className="report-group"><h3>AI tools</h3>{p.tools.length ? <ul>{p.tools.map((t) => <Row key={t.tool} title={toolNamed(t.tool)} note={t.subjects.map((s) => s.subject).join(', ')}><b>{t.uses}</b></Row>)}</ul> : <p className="soft">No AI tool in these days.</p>}</section>
    </Window>
  );
}

/** Who uses the app and how: the people of one school, or those with an account of their own. */
export function Usage({ school, days }: { school?: string; days: number }) {
  const { data, isError, refetch } = useData<Analysis>(`/api/super-admin/usage-analysis?${new URLSearchParams({ ...(school ? { scope: 'school', adminId: school } : { scope: 'individual' }), days: `${days}` })}`);
  const [who, setWho] = useState<Who>('students'), [show, setShow] = useState<'all' | 'active' | 'inactive'>('all'), [plan, setPlan] = useState<Plan | ''>(''), [text, setText] = useState(''), [open, setOpen] = useState<Person | null>(null);
  if (!data) return <Card>{isError ? <Failed what="The numbers" onRetry={() => void refetch()} /> : <Loading rows={6} label="Counting" />}</Card>;
  const { summary: s, people } = data[who], pupils = who === 'students', word = text.trim().toLowerCase(), plans = data.plans?.[who];
  const rows = people.filter((p) => (show === 'all' || (show === 'active') === p.active) && (!plan || p.plan === plan) && (!word || `${p.name} ${p.email}`.toLowerCase().includes(word)));
  const numbers: [string, string | number, string][] = [['Active', `${s.active} of ${s.total}`, `${s.activePct}%`], ['Time in the app', s.totalTimeLabel, `${s.avgMinutesPerActive} min for each active person`], ['AI tools used', s.aiToolUses, `and ${plural(s.vidyaQuestions, 'question')} to Vidya`], ['Videos', s.videoTimeLabel, plural(s.videosWatched, 'video')], ...(pupils ? [['Exams written', s.examAttempts, ''], ['Homework handed in', s.homeworkSubmitted, ''], ['Chapters', s.chaptersCompleted, `${plural(s.contentOpens, 'item')} opened`]] as [string, string | number, string][] : [])];
  return <>
    <Card>
      <div className="find-line"><Segment label="Who" options={[{ value: 'students', label: `Students (${data.students.summary.total})` }, { value: 'teachers', label: `Teachers (${data.teachers.summary.total})` }]} value={who} onChange={(w) => { setWho(w); setPlan(''); }} /></div>
      <dl className="numbers">{numbers.map(([name, value, hint]) => <div key={name}><dt>{name}</dt><dd>{typeof value === 'number' ? value.toLocaleString('en-IN') : value}</dd>{hint && <dd className="soft">{hint}</dd>}</div>)}</dl>
    </Card>
    <div className="side-by-side">
      <Card><Head title="AI tools used most" />{s.topTools.length ? <ul>{s.topTools.map((t) => <Row key={t.tool} title={toolNamed(t.tool)} note={[plural(t.users, pupils ? 'student' : 'teacher'), t.topSubjects.map((x) => x.subject).join(', ')].filter(Boolean).join(': ')}><b>{t.uses}</b></Row>)}</ul> : <p className="soft">No AI tool in these days.</p>}</Card>
      <Card><Head title="Subjects used most" />{s.topSubjects.length ? <ul className="bars">{s.topSubjects.map((x) => <li key={x.subject}><p><b>{x.subject}</b><span>{x.uses}</span></p><Meter value={(x.uses / Math.max(1, s.topSubjects[0].uses)) * 100} label={x.subject} /></li>)}</ul> : <p className="soft">No subject in these days.</p>}</Card>
    </div>
    <Card>
      <Head title={pupils ? 'The students' : 'The teachers'} />
      <div className="find-line">
        <Segment label="Show" options={[{ value: 'all', label: `All (${s.total})` }, { value: 'active', label: `Active (${s.active})` }, { value: 'inactive', label: `Quiet (${s.inactive})` }]} value={show} onChange={setShow} />
        {plans && <Segment label="Plan" options={[{ value: '', label: 'Every plan' }, ...(Object.keys(PLANS) as Plan[]).map((k) => ({ value: k, label: `${PLANS[k].label} (${plans[k].total})` }))]} value={plan} onChange={setPlan} />}
        <SearchBox label="Search a name or email" value={text} onChange={setText} />
      </div>
      <DataTable<Person> label={pupils ? 'Students' : 'Teachers'} rows={rows} rowKey={(p) => p.id} empty={<Empty picture="people" title="Nobody here" text="Nobody fits these choices." />} columns={[
        { key: 'name', head: 'Name', sort: (p) => p.name, cell: (p) => <span className="person"><span><b>{p.name}</b><small>{[p.classNumber && classWords(p.classNumber), p.email].filter(Boolean).join(', ')}</small></span></span> },
        ...(plans ? [{ key: 'plan', head: 'Plan', cell: (p: Person) => (p.plan ? <Chip tone={PLANS[p.plan].tone}>{PLANS[p.plan].label}</Chip> : '') }] : []),
        { key: 'time', head: 'Time', sort: (p) => p.minutes, cell: (p) => p.timeLabel },
        { key: 'ai', head: 'AI tools', wideOnly: true, sort: (p) => p.aiToolUses, cell: (p) => (p.aiToolUses ? `${p.aiToolUses}${p.topTool ? `, mostly ${toolNamed(p.topTool)}` : ''}` : '0') },
        { key: 'last', head: 'Last sign-in', sort: (p) => p.lastLogin ?? '', cell: (p) => dayWords(p.lastLogin) || 'Never' },
        { key: 'do', head: '', cell: (p) => <Button look="plain" small aria-label={`Open ${p.name}`} onClick={() => setOpen(p)}>Open</Button> }]} />
      {data.notes?.map((n) => <p key={n} className="soft found">{n}</p>)}
    </Card>
    {open && <OnePerson p={open} close={() => setOpen(null)} />}
  </>;
}
