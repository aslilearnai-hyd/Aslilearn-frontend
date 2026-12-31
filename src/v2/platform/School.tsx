import { useState } from 'react';
import { Download, Pencil, Power } from 'lucide-react';
import { Link, useParams } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { formatInr } from '@/lib/individual-subscription';
import { schoolRoleAccessFromAdmin } from '@/lib/school-role-access';
import { ApiError, useApi, useData } from '../data/api';
import { download } from '../data/download';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, Chip, Head, Meter } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { dayWords, type Tone } from '../lib/dates';
import { plural } from '../lib/text';
import { Facts } from '../shared/Facts';
import { useSave } from '../data/save';
import { isActive, nameOf, SCHOOLS, useBoards, useSchoolChange, useSchools, type School } from './data';
import { accessWords } from './RoleAccess';
import { digits, stateName } from './school-rules';
import '../shared/office.css';

type Money = { id: string; amount: number; currency: string; status: string; method?: string; createdAt: string | null };
type Plan = { id: string; status: string; planId?: string; currentStart: string | null; currentEnd: string | null; paidCount?: number; totalCount?: number };
export type Razorpay = { razorpayConfigured: boolean; razorpayError: string | null; payments: Money[]; subscriptions: Plan[] };
type Detail = { profile: School; stats: { students: number; teachers: number; licensedStudents: number; licensedTeachers: number; accountSeatsNotes: string }; billing?: Razorpay };

function Seats({ id, stats }: { id: string; stats: Detail['stats'] }) {
  const [students, setStudents] = useState(`${stats.licensedStudents}`), [teachers, setTeachers] = useState(`${stats.licensedTeachers}`), [note, setNote] = useState(stats.accountSeatsNotes);
  const save = useSave<{ licensedStudents: number; licensedTeachers: number; accountSeatsNotes: string }>('PUT', `${SCHOOLS}/${id}/account-seats`, [SCHOOLS]);
  const Used = ({ who, used, agreed }: { who: string; used: number; agreed: number }) => <div className="seat"><p><b>{who}</b><span>{agreed ? `${used} of ${agreed}` : `${used}, no limit agreed`}</span></p>{agreed > 0 && <Meter value={(used / agreed) * 100} label={`${who}: seats used`} tone={used > agreed ? 'bad' : used / agreed > 0.9 ? 'warn' : 'info'} />}</div>;
  return (
    <Card>
      <Head title="Seats" note="How many accounts were agreed. The used ones are counted by themselves." />
      <div className="seats"><Used who="Students" used={stats.students} agreed={stats.licensedStudents} /><Used who="Teachers" used={stats.teachers} agreed={stats.licensedTeachers} /></div>
      <form className="form-grid" onSubmit={(e) => { e.preventDefault(); save.run({ licensedStudents: +students || 0, licensedTeachers: +teachers || 0, accountSeatsNotes: note.trim() }, 'The seats are saved'); }}>
        <TextField label="Seats for students" inputMode="numeric" value={students} onChange={(e) => setStudents(digits(e.target.value, 6))} />
        <TextField label="Seats for teachers" inputMode="numeric" value={teachers} onChange={(e) => setTeachers(digits(e.target.value, 6))} />
        <TextField label="Note" placeholder="For example: plan for the year 2026" value={note} onChange={(e) => setNote(e.target.value)} />
        <div className="card-actions"><Button type="submit" busy={save.busy}>Save the seats</Button></div>
      </form>
    </Card>
  );
}

type Payer = { id: string; name: string; email: string; class?: string; section?: string; status: string; paymentMode?: string; validUntil?: string | null };
const PAYS: Record<string, [string, Tone]> = { paid: ['Paid', 'ok'], trial: ['Free days', 'info'], expired: ['Not paid', 'bad'] };
/** Only for a school whose students pay for themselves. */
function Payers({ school }: { school: School }) {
  const path = `${SCHOOLS}/${school.id}/student-subscriptions`, list = useApi<{ summary: Record<string, number>; students: Payer[] }>(path), { toast } = useToast(), price = school.studentAnnualPriceInr ?? 0;
  const [who, setWho] = useState<Payer | null>(null), pay = useSave<{ student: string; amountInr: number }>('PATCH', ({ student }) => `${path}/${student}/activate`, [path]);
  const file = (kind: 'xlsx' | 'pdf') => void download(`${path}/export?format=${kind}`, `students-who-pay.${kind}`).catch((e: Error) => toast({ title: e.message, variant: 'destructive' }));
  const { summary: s, students } = list.data ?? {};
  return (
    <Card>
      <Head title="Students who pay themselves" note={s && `${plural(s.paid ?? 0, 'student')} paid, ${s.trial ?? 0} in the free days, ${s.expired ?? 0} not paid`}><Button look="plain" small icon={Download} onClick={() => file('xlsx')}>Excel</Button><Button look="plain" small icon={Download} onClick={() => file('pdf')}>PDF</Button></Head>
      {!students ? (list.isError ? <Failed what="The students" onRetry={() => void list.refetch()} /> : <Loading label="Loading the students" />) : (
        <DataTable label="Students who pay themselves" rows={students} rowKey={(p) => p.id} step={10} empty={<Empty picture="people" title="No students yet" text="The school has no student accounts." />} columns={[
          { key: 'name', head: 'Student', sort: (p) => p.name, cell: (p) => <span className="person"><span><b>{p.name}</b><small>{p.email}</small></span></span> },
          { key: 'class', head: 'Class', sort: (p) => p.class, cell: (p) => [p.class, p.section].filter(Boolean).join('-') || '–' },
          { key: 'status', head: 'Payment', sort: (p) => p.status, cell: (p) => { const [text, tone] = PAYS[p.status] ?? ['Not needed', 'info']; return <Chip tone={tone}>{text}</Chip>; } },
          { key: 'until', head: 'Until', wideOnly: true, sort: (p) => p.validUntil, cell: (p) => dayWords(p.validUntil) || '–' },
          { key: 'do', head: '', cell: (p) => p.status !== 'paid' && <Button look="plain" small onClick={() => setWho(p)}>Mark as paid</Button> },
        ]} />)}
      <Window open={Boolean(who)} onOpenChange={() => setWho(null)} title={`Has ${who?.name} paid?`} note={`${formatInr(price)} for one year. The account opens at once.`} footer={<><Button look="plain" onClick={() => setWho(null)}>Not yet</Button><Button busy={pay.busy} onClick={() => pay.run({ student: who!.id, amountInr: price }, `${who!.name} is marked as paid`, () => setWho(null))}>Yes, paid</Button></>}>{null}</Window>
    </Card>
  );
}

/** Off: nobody of the school can sign in, everything stays. The server does not delete schools. */
function OnOff({ school }: { school: School }) {
  const change = useSchoolChange(), off = useSave<void>('DELETE', `${SCHOOLS}/${school.id}`, ['/api/super-admin/']);
  if (!isActive(school)) return <Button icon={Power} busy={change.busy} onClick={() => change.run({ id: school.id, isActive: true }, 'The school is active again')}>Switch on again</Button>;
  return <Sure trigger={<Button look="plain" icon={Power}>Switch off</Button>} title={`Switch off ${nameOf(school)}?`} note="Its administrator cannot sign in any more. Students, teachers and all their work are kept, and you can switch it on again at any time." yes="Switch off" busy={off.busy} run={(done) => off.run(undefined, 'The school is switched off', done)} />;
}

export function Billing({ billing, note = 'From Razorpay, found by the email of the administrator.' }: { billing: Razorpay; note?: string }) {
  if (!billing.razorpayConfigured) return <Card><Head title="Payments on Razorpay" /><Empty picture="certificate" title="Online payments are not connected" text="The keys of Razorpay are missing on the server. Until then no payments show here." /></Card>;
  return (
    <Card>
      <Head title="Payments on Razorpay" note={note} />
      {billing.razorpayError && <p className="problem" role="alert">{billing.razorpayError}</p>}
      {billing.subscriptions.length > 0 && <DataTable label="Subscriptions" rows={billing.subscriptions} rowKey={(s) => s.id} empty={null} columns={[
        { key: 'id', head: 'Subscription', cell: (s) => <b>{s.planId || s.id}</b> }, { key: 'status', head: 'State', cell: (s) => <Chip tone={s.status === 'active' ? 'ok' : 'info'}>{s.status}</Chip> },
        { key: 'time', head: 'Time', cell: (s) => [dayWords(s.currentStart), dayWords(s.currentEnd)].filter(Boolean).join(' to ') || '–' }, { key: 'paid', head: 'Paid', cell: (s) => `${s.paidCount ?? 0} of ${s.totalCount ?? '–'}` }]} />}
      <DataTable label="Payments" rows={billing.payments} rowKey={(p) => p.id} empty={<Empty picture="certificate" title="No payments yet" text="New ones show here by themselves." />} columns={[
        { key: 'id', head: 'Payment', cell: (p) => <b>{p.id}</b> }, { key: 'day', head: 'Day', sort: (p) => p.createdAt, cell: (p) => dayWords(p.createdAt) || '–' }, { key: 'amount', head: 'Amount', sort: (p) => p.amount, cell: (p) => formatInr(p.amount) },
        { key: 'status', head: 'State', cell: (p) => <Chip tone={p.status === 'captured' ? 'ok' : p.status === 'failed' ? 'bad' : 'info'}>{p.status}</Chip> }, { key: 'method', head: 'Way', wideOnly: true, cell: (p) => p.method || '–' }]} />
    </Card>
  );
}

/** The payments come from Razorpay, slowly: the page does not wait for them. */
function Paid({ id }: { id: string }) {
  const { data, isError, refetch } = useData<Detail>(`${SCHOOLS}/${id}/school-detail`);
  if (data) return data.billing ? <Billing billing={data.billing} /> : null;
  return <Card><Head title="Payments on Razorpay" />{isError ? <Failed what="The list of payments" onRetry={() => void refetch()} /> : <Loading label="Loading the payments" />}</Card>;
}

export default function SchoolPage() {
  const { id } = useParams<{ id: string }>(), { data, error, refetch } = useData<Detail>(`${SCHOOLS}/${id}/school-detail?lite=1`), boards = useBoards(), s = useSchools().data?.find((x) => x.id === id) ?? data?.profile, // the list knows more about a school than its own page
     at = s?.schoolDetails ?? {};
  if (!data || !s) return <Sheet back={['/super-admin/schools', 'All schools']}><Card>{!error ? <Loading rows={6} label="Loading the school" /> : error instanceof ApiError && error.status === 404 ? <Empty picture="people" title="This school is not here" text="It may have been taken away. Look for it in the list of schools."><Link href="/super-admin/schools" className={buttonClass('plain')}>All schools</Link></Empty> : <Failed what="The school" onRetry={() => void refetch()} />}</Card></Sheet>;
  return (
    <Sheet back={['/super-admin/schools', 'All schools']} title={nameOf(s)} note={[s.email, !isActive(s) && 'Switched off: its administrator cannot sign in'].filter(Boolean).join('. ')} actions={<><OnOff school={s} /><Link href={`/super-admin/schools/${id}/edit`} className={buttonClass()}><Pencil aria-hidden="true" />Change</Link></>}>
      <Seats key={`${id}${data.stats.licensedStudents}`} id={id} stats={data.stats} />
      <Card><Head title="School" /><Facts items={[
          ['Address', [at.doorNo, at.street, at.area].filter(Boolean).join(', ')], ['City', at.city], ['District', at.district], ['State', stateName(s.state || at.state) || s.state], ['PIN code', s.pin], ['Board', boards.nameOf(s.curriculumBoard)],
          ['Classes', at.classesFrom && `${at.classesFrom} to ${at.classesTo || at.classesFrom}`], ['Language', at.medium], ['Kind', at.schoolType], ['Students in all', at.totalStrength], ['IIT books', s.isAsliPrepExclusive ? s.iitCategories?.map((c) => c[0] + c.slice(1).toLowerCase()).join(', ') || 'Asli Prep, no book chosen' : ''],
        ]} /></Card>
      <Card><Head title="Administrator" /><Facts items={[['Name', s.name], ['Email', s.email], ['First contact', s.contactPerson], ['Phone', s.phone], ['Second contact', s.secondaryContactPerson], ['Phone of the second contact', s.secondaryContactPhone], ['Here since', dayWords(s.joinDate)]]} /></Card>
      <Card><Head title="What each role can open" /><Facts items={accessWords(schoolRoleAccessFromAdmin(s))} /></Card>
      {s.studentBillingEnabled && <Payers school={s} />}
      <Paid id={id} />
    </Sheet>
  );
}
