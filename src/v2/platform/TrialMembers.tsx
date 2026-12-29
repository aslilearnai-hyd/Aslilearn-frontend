import { useState, type ReactNode } from 'react';
import { Plus, SlidersHorizontal, Trash2 } from 'lucide-react';
import { formatInr } from '@/lib/individual-subscription';
import { CURRICULUM_BOARD_OPTIONS, INDIVIDUAL_CLASS_OPTIONS } from '@/lib/individual-signup';
import { TEACHER_AI_TOOLS } from '@/lib/teacher-ai-tools';
import { fromAddress, GOALS, mistakes, signUpBody, subjectsFor, withOffered, type SignUp } from '../auth/signup';
import { namesOf, type SubjectGroup } from '../shared/board-subjects';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip, Head, Stats } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { DataTable } from '../kit/DataTable';
import { DateField } from '../kit/DateField';
import { SearchBox, Segment, TextArea, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { PasswordField } from '../kit/PasswordField';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { dayKey, dayWords } from '../lib/dates';
import { classWords, plural, typedWords } from '../lib/text';
import { TOOLS } from '../shared/student-tools';
import { useSave } from '../data/save';
import { ChosenBar, Tick, useChosen } from '../shared/Chosen';
import { useTyped } from '../shared/address';
import { digits } from './school-rules';
import { findMembers, key, stateOf, stateWords, type Member, type State } from './trial-rules';
import '../shared/office.css';

const PATH = '/api/super-admin/trial-members';
type Answer = { members: Member[]; summary: { total: number; trialActive: number; exceeded: number; paid: number; conversionRate: number; students: number; teachers: number; revenueInr: number }; contentTypeOptions: string[]; defaultTrialDays: number };
const options = (list: readonly string[]) => list.map((value) => ({ value, label: value })), KINDS: Record<string, string> = { TextBook: 'Books', Material: 'Notes', Workbook: 'Workbooks' };
const toolsFor = (role: Member['role']) => (role === 'student' ? TOOLS.map((t) => ({ value: t.id, title: t.name })) : TEACHER_AI_TOOLS.map((t) => ({ value: t.id, title: t.title })));

/** Nothing chosen means everything is open: the server reads it so. */
function Limits({ role, types, content, tools, onContent, onTools }: { role: Member['role']; types: string[]; content: string[]; tools: string[]; onContent: (v: string[]) => void; onTools: (v: string[]) => void }) {
  return <>
    <Choices many short label="Content" help={content.length ? 'Only these.' : 'Nothing chosen: everything is open.'} options={types.map((value) => ({ value, title: KINDS[value] ?? value }))} value={content} onChange={onContent} />
    <Choices many short label="AI tools" help={tools.length ? 'Only these.' : 'Nothing chosen: every tool is open.'} options={toolsFor(role)} value={tools} onChange={onTools} />
  </>;
}

type ExamRow = { _id: string; title: string; classNumber?: string; subject?: string; isActive?: boolean };
/** Until somebody chooses here, a student has the exams of the own class. */
function Exams({ value, own, onChange }: { value: string[]; own: boolean; onChange: (v: string[]) => void }) {
  const { data, isError, refetch } = useData<ExamRow[]>('/api/super-admin/exams'), [typed, setTyped] = useState(''), words = typedWords(typed);
  if (!data) return isError ? <Failed what="The exams" onRetry={() => void refetch()} /> : <Loading label="Loading the exams" />;
  const list = data.filter((e) => e.isActive !== false), still = value.filter((id) => list.some((e) => e._id === id)), some = list.filter((e) => value.includes(e._id) || words.every((w) => `${e.title} ${e.classNumber} ${e.subject}`.toLowerCase().includes(w)));
  if (!list.length) return <p className="soft">There are no exams yet.</p>;
  return <>{list.length > 8 && <SearchBox label="Find an exam" value={typed} onChange={setTyped} />}<Choices many label="Exams" help={own ? `${plural(still.length, 'exam')} chosen.` : 'Nothing chosen yet: the student has the exams of the own class.'} options={some.slice(0, 30).map((e) => ({ value: e._id, title: e.title, note: e.classNumber && classWords(e.classNumber) }))} value={still /* an exam that is gone would make the server refuse all */} onChange={onChange} />{some.length > 30 && <p className="soft">Type a name to see the other {some.length - 30}.</p>}</>;
}

const Part = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => <section className="part"><Head title={title} note={note} />{children}</section>;

function MemberWindow({ m, types, close }: { m: Member; types: string[]; close: () => void }) {
  const [days, setDays] = useState('7'), [amount, setAmount] = useState(m.trialPaymentAmount != null ? `${m.trialPaymentAmount}` : ''), [paidOn, setPaidOn] = useState(m.trialPaidAt ? dayKey(m.trialPaidAt) : ''), [method, setMethod] = useState(m.trialPaymentMethod || 'upi'), [reference, setReference] = useState(m.trialPaymentReference ?? '');
  const [content, setContent] = useState(m.trialAllowedContentTypes), [tools, setTools] = useState(m.trialAllowedAiTools), [exams, setExams] = useState<string[] | null>(null), [note, setNote] = useState(m.trialAdminNotes), [on, setOn] = useState(m.isActive);
  const save = useSave<object>('PUT', `${PATH}/${m.id}`, [PATH]), gone = useSave<void>('DELETE', `${PATH}/${m.id}?role=${m.role}`, [PATH]), state = stateOf(m), [text, tone] = stateWords(m);
  const send = (body: object, said: string) => save.run({ role: m.role, ...body }, said, close);
  return (
    <Window open side onOpenChange={close} title={m.fullName || m.email} note={[m.role === 'student' ? classWords(m.classNumber) : 'Teacher', m.email, m.phone].filter(Boolean).join(', ')}
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={() => send({ trialAllowedContentTypes: content, trialAllowedAiTools: tools, ...(exams && { trialAssignedExams: exams }), trialAdminNotes: note, isActive: on }, 'Saved')}>Save</Button></>}>
      <Part title="Trial" note={state === 'paid' ? `Paid on ${dayWords(m.trialPaidAt, '–')}` : m.trialEndsAt ? `${state === 'over' ? 'Ended' : 'Ends'} on ${dayWords(m.trialEndsAt, '–')}` : undefined}><p><Chip tone={tone}>{text}</Chip></p>
        {state !== 'paid' && <div className="form-line"><TextField label="Free days from today" inputMode="numeric" value={days} onChange={(e) => setDays(digits(e.target.value, 3))} /><Button look="plain" disabled={!+days} busy={save.busy} onClick={() => send({ trialDays: +days }, `${plural(+days, 'day')} from today`)}>Give</Button>{state === 'trial' && <Button look="quiet" busy={save.busy} onClick={() => send({ subscriptionStatus: 'expired' }, 'The trial is over')}>End it now</Button>}</div>}
      </Part>
      <Part title="Payment" note="For money that came another way than through the app."><div className="form-grid">
        <TextField label="Amount in rupees" inputMode="numeric" value={amount} onChange={(e) => setAmount(digits(e.target.value, 7))} />
        <DateField label="Day" optional max={new Date()} value={paidOn} onChange={setPaidOn} />
        <Select label="Way" options={[{ value: 'upi', label: 'UPI' }, { value: 'bank', label: 'Bank' }, { value: 'manual', label: 'By hand' }, { value: 'other', label: 'Other' }]} value={method} onChange={setMethod} />
        <TextField label="Number of the payment" value={reference} onChange={(e) => setReference(e.target.value)} />
        <div className="card-actions"><Button look="plain" busy={save.busy} disabled={!amount} onClick={() => send({ subscriptionStatus: 'active', trialPaymentAmount: +amount, trialPaymentMethod: method, trialPaymentReference: reference.trim(), ...(paidOn && { trialPaidAt: new Date(`${paidOn}T12:00`).toISOString() }) }, state === 'paid' ? 'The payment is saved' : `${m.fullName} is unlocked`)}>{state === 'paid' ? 'Save the payment' : 'Mark as paid and unlock'}</Button></div>
      </div></Part>
      <Part title="What they can open"><Limits role={m.role} types={types} content={content} tools={tools} onContent={setContent} onTools={setTools} />{m.role === 'student' && <Exams own={Boolean(exams) || Boolean(m.trialExamAccessConfigured)} value={exams ?? m.trialAssignedExams} onChange={setExams} />}</Part>
      <Part title="Account"><TextArea label="Note, only for the platform office" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        <label className="check"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />Can sign in</label>
        <Sure trigger={<Button look="quiet" icon={Trash2}>Delete the account</Button>} title={`Delete ${m.fullName}?`} note="The account and all that belongs to it are gone for good." yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The account is deleted', () => { done(); close(); })} />
      </Part>
    </Window>
  );
}

function AddMember({ days, close }: { days: number; close: () => void }) {
  const [typed, setForm] = useState<SignUp>(() => fromAddress('')), list = useData<SubjectGroup[]>(subjectsFor(typed)), offered = namesOf(list.data), f = withOffered(typed, offered), [tried, setTried] = useState(false), [note, setNote] = useState(''), bad = mistakes(f), wrong = tried ? bad : {}, save = useSave<object>('POST', PATH, [PATH]);
  const set = (part: Partial<SignUp>) => setForm({ ...f, ...part }), text = (name: 'fullName' | 'email' | 'phone' | 'schoolName' | 'password') => ({ value: f[name], error: wrong[name]?.replace('your ', 'the '), onChange: (e: { target: { value: string } }) => set({ [name]: e.target.value }) });
  return (
    <Window open side onOpenChange={close} title="New member" note={`Somebody without a school. The trial is ${days} days.`} footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={() => { setTried(true); if (!Object.keys(bad).length) save.run({ ...signUpBody(f), trialAdminNotes: note.trim() }, `${f.fullName.trim()} can sign in now`, close); }}>Add the member</Button></>}>
      <div className="form-grid">
        <div className="whole"><Segment showLabel label="Who" options={[{ value: 'student', label: 'Student' }, { value: 'teacher', label: 'Teacher' }]} value={f.role} onChange={(role) => set({ role })} /></div>
        <TextField label="Name" {...text('fullName')} /><TextField label="Phone" type="tel" {...text('phone')} />
        <TextField label="Email" type="email" autoCapitalize="none" spellCheck={false} {...text('email')} /><PasswordField label="Password" autoComplete="new-password" help="At least 6 characters." {...text('password')} />
        <TextField label="School" {...text('schoolName')} />
        <Select label="Board" options={options(CURRICULUM_BOARD_OPTIONS)} value={f.curriculumBoard} onChange={(curriculumBoard) => set({ curriculumBoard })} />
        {f.role === 'student' && <Select label="Class" options={options(INDIVIDUAL_CLASS_OPTIONS)} value={f.classNumber} error={wrong.classNumber?.replace('your', 'the')} onChange={(classNumber) => set({ classNumber })} />}
        <div className="whole"><Choices many short label="Wants to learn for" error={wrong.interestedCourses} options={GOALS.map((value) => ({ value, title: value }))} value={f.interestedCourses} onChange={(interestedCourses) => set({ interestedCourses })} /></div>
        <div className="whole">{list.isError && <Failed what="The subjects" onRetry={() => void list.refetch()} />}
          <Choices many short label="Subjects" error={wrong.interestedSubjects} options={offered.map((value) => ({ value, title: value }))} value={f.interestedSubjects} onChange={(interestedSubjects) => set({ interestedSubjects })} /></div>
        <div className="whole"><TextArea label="Note, only for the platform office" rows={2} value={note} onChange={(e) => setNote(e.target.value)} /></div>
      </div>
    </Window>
  );
}

/** The same limits for many. Students and teachers have other tools, so it is one kind at a time. */
function ManyWindow({ members, types, close }: { members: Member[]; types: string[]; close: () => void }) {
  const [content, setContent] = useState<string[]>([]), [tools, setTools] = useState<string[]>([]), save = useSave<object, { data: { updated: unknown[]; failed: { id: string; reason: string }[] } }>('POST', `${PATH}/apply-defaults`, [PATH]);
  return <Window open side onOpenChange={close} title={`What ${plural(members.length, 'member')} can open`} note="It takes the place of what was chosen for each of them." footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={() => save.run({ memberIds: members.map(({ id, role }) => ({ id, role })), trialAllowedContentTypes: content, trialAllowedAiTools: tools }, ({ data: { updated, failed } }) => (failed.length ? { title: `Saved for ${updated.length} of ${plural(members.length, 'member')}`, description: failed.map((x) => `${members.find((m) => m.id === x.id)?.fullName ?? 'Somebody'}: ${x.reason}`).join('. '), variant: 'destructive' } : `Saved for ${plural(members.length, 'member')}`), close)}>Save for all</Button></>}><Limits role={members[0].role} types={types} content={content} tools={tools} onContent={setContent} onTools={setTools} /></Window>;
}

export default function TrialMembers() {
  const { data, isError, refetch } = useData<Answer>(PATH), [typed, setTyped] = useTyped(), [state, setState] = useState<State | 'all'>('all'), [role, setRole] = useState<Member['role']>('student');
  const [open, setOpen] = useState<Member | null>(null), [adding, setAdding] = useState(false), [many, setMany] = useState(false), chosen = useChosen((data?.members ?? []).filter((m) => m.role === role), key);
  if (!data) return <Sheet><Card>{isError ? <Failed what="The trial members" onRetry={() => void refetch()} /> : <Loading rows={8} label="Loading the trial members" />}</Card></Sheet>;
  const { members, summary: s, contentTypeOptions: types } = data, list = findMembers(members, typed, state, role), { picked } = chosen;
  return (
    <Sheet note="People without a school: they try it for free and then pay by themselves." actions={<Button icon={Plus} onClick={() => setAdding(true)}>Add a member</Button>}>
      <Stats items={[
        { value: `${s.total}`, title: 'Members', note: `${plural(s.students, 'student')}, ${plural(s.teachers, 'teacher')}`, picture: 'people' }, { value: `${s.trialActive}`, title: 'In the trial', note: 'They can still try', picture: 'clock' },
        { value: `${s.exceeded}`, title: 'Trial is over', note: 'They have not paid', picture: 'calendar' }, { value: `${s.paid}`, title: 'Paid', note: `${s.conversionRate}% of all, ${formatInr(s.revenueInr)}`, picture: 'certificate' },
      ]} />
      <Card>
        <div className="find-line"><SearchBox label="Name, email, phone or school" value={typed} onChange={setTyped} /><Segment label="Who" options={[{ value: 'student', label: 'Students' }, { value: 'teacher', label: 'Teachers' }]} value={role} onChange={(r) => { setRole(r); chosen.none(); }} />
          <Select hideLabel label="Which members" options={[{ value: 'all', label: 'All' }, { value: 'trial', label: 'In the trial' }, { value: 'over', label: 'Trial is over' }, { value: 'paid', label: 'Paid' }]} value={state} onChange={(v) => setState(v as State | 'all')} /></div>
        <ChosenBar of={chosen} rows={list}><Button look="plain" small icon={SlidersHorizontal} onClick={() => setMany(true)}>What they can open</Button></ChosenBar>
        <DataTable<Member> key={role + state} label="Members" rows={list} rowKey={key} empty={<Empty picture="people" title={typed || state !== 'all' ? 'Nobody fits' : 'Nobody yet'} text={typed || state !== 'all' ? 'Try other words, or show all.' : 'Who signs up on the website shows here.'} />} columns={[
          { key: 'name', head: 'Member', sort: (m) => m.fullName, cell: (m) => <span className="person"><Tick of={chosen} row={m} name={m.fullName} /><span><b>{m.fullName}</b><small>{m.email}</small></span></span> },
          { key: 'class', head: role === 'student' ? 'Class' : 'School', wideOnly: true, sort: (m) => (role === 'student' ? m.classNumber : m.schoolName), cell: (m) => (role === 'student' ? classWords(m.classNumber) : m.schoolName) || '–' },
          { key: 'state', head: 'State', sort: (m) => stateWords(m)[0], cell: (m) => { const [text, tone] = stateWords(m); return <>{<Chip tone={tone}>{text}</Chip>} {!m.isActive && <Chip tone="bad">Cannot sign in</Chip>}</>; } },
          { key: 'here', head: 'Joined', wideOnly: true, sort: (m) => m.createdAt, cell: (m) => dayWords(m.createdAt, '–') },
          { key: 'ends', head: 'Trial until', sort: (m) => m.trialEndsAt, cell: (m) => dayWords(m.trialEndsAt, '–') },
          { key: 'do', head: '', cell: (m) => <Button look="plain" small onClick={() => setOpen(m)}>Open</Button> },
        ]} />
      </Card>
      {open && <MemberWindow m={open} types={types} close={() => setOpen(null)} />}{adding && <AddMember days={data.defaultTrialDays} close={() => setAdding(false)} />}{many && picked.length > 0 && <ManyWindow members={picked} types={types} close={() => { setMany(false); chosen.none(); }} />}
    </Sheet>
  );
}
