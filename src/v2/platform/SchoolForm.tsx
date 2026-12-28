import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useLocation, useParams } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { schoolRoleAccessFromAdmin } from '@/lib/school-role-access';
import { useSend } from '../data/api';
import { uploadFile } from '../data/upload';
import { Sheet } from '../frame/Frame';
import { toFirstMistake } from '../lib/first-mistake';
import { Button, Card, Head } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { Segment, TextField } from '../kit/Field';
import { PasswordField } from '../kit/PasswordField';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Upload } from '../kit/Upload';
import { fileUrl } from '../shared/files';
import { nameOf, SCHOOLS, useBoards, useProducts, useSchools, type Access, type School } from './data';
import { RoleAccess } from './RoleAccess';
import { accessMistake, bodyOf, digits, formOf, KINDS, MEDIUMS, mistakes, STATES, type FieldName, type SchoolForm } from './school-rules';
import '../shared/office.css';

const options = (list: readonly string[]) => list.map((value) => ({ value, label: value }));
const CLASSES = Array.from({ length: 12 }, (_, i) => ({ value: `${i + 1}`, label: `Class ${i + 1}` }));
const Part = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => <Card><Head title={title} note={note} /><div className="form-grid">{children}</div></Card>;

/** The picture is sent at once; the school keeps it when the form is saved. */
function Logo({ value, onChange }: { value: string; onChange: (path: string) => void }) {
  const [wrong, setWrong] = useState(''), [busy, setBusy] = useState(false);
  const send = (file: File) => { setBusy(true); setWrong(''); void uploadFile(file, () => {}, new AbortController().signal, { path: `${SCHOOLS}/upload-logo`, field: 'logo' }).then(onChange, (e: Error) => setWrong(e.message)).finally(() => setBusy(false)); };
  return (
    <div className="whole logo-field">
      {value && <img src={fileUrl(value)} alt="Logo of the school" />}
      <Upload label={busy ? 'Sending the logo' : value ? 'Another logo' : 'Logo'} locked={busy} accept={['.jpg', '.jpeg', '.png', '.webp']} words="JPG, PNG or WebP" maxMb={3} items={[]} error={wrong} onAdd={([f]) => send(f)} onRemove={() => {}} onError={setWrong} />
      {value && <Button look="quiet" onClick={() => onChange('')}>Remove the logo</Button>}
    </div>
  );
}

function Form({ school, taken }: { school?: School; taken: string[] }) {
  const [f, setForm] = useState<SchoolForm>(() => formOf(school)), [access, setAccess] = useState<Access>(() => schoolRoleAccessFromAdmin(school ?? {})), [wrong, setWrong] = useState<Partial<Record<FieldName, string>>>({}), [problem, setProblem] = useState('');
  const boards = useBoards(), products = useProducts().data ?? [], page = useRef<HTMLFormElement>(null), [, go] = useLocation(), { toast } = useToast(), back = school ? `/super-admin/schools/${school.id}` : '/super-admin/schools';
  const save = useSend<ReturnType<typeof bodyOf>, { data?: { id?: string } }>(school ? 'PUT' : 'POST', school ? `${SCHOOLS}/${school.id}` : SCHOOLS, ['/api/super-admin/']);

  const set = (change: Partial<SchoolForm>) => { setForm((old) => ({ ...old, ...change })); setWrong((w) => Object.fromEntries(Object.entries(w).filter(([k]) => !(k in change)))); };
  const text = (name: FieldName, clean = (v: string) => v) => ({ name, value: f[name], error: wrong[name], onChange: (e: { target: { value: string } }) => set({ [name]: clean(e.target.value) }) });
  const pick = (name: FieldName) => ({ value: f[name], error: wrong[name], onChange: (v: string) => set({ [name]: v }) });
  const number = (most: number) => (v: string) => digits(v, most);
  const classes = CLASSES.filter((c) => +c.value >= +f.classesFrom && +c.value <= +f.classesTo), tracks = products.filter((p) => p.isActive !== false).map((p) => ({ value: p.code, title: p.label }));

  function submit(e: FormEvent) {
    e.preventDefault();
    const bad = mistakes(f, !school, taken), no = accessMistake(access);
    flushSync(() => { setWrong(bad); setProblem(no); });
    if (toFirstMistake(page.current)) return;
    save.mutate(bodyOf(f, access), { onSuccess: () => { toast({ title: school ? 'The school is saved' : 'The school is added', description: school ? undefined : `${f.email.trim()} can sign in now.` }); go(back); }, onError: (error) => setProblem(error.message) });
  }
  return (
    <form ref={page} className="long-form" onSubmit={submit} noValidate autoComplete="off">
      <Part title="School">
        <TextField label="Name of the school" {...text('schoolName')} />
        <Select label="Kind of school" options={options(KINDS)} {...pick('schoolType')} />
        <TextField label="Students in all" inputMode="numeric" {...text('totalStrength', number(6))} />
        <TextField label="Door number" {...text('doorNo')} />
        <TextField label="Street" {...text('street')} />
        <TextField label="Area" {...text('area')} />
        <TextField label="City" {...text('city')} />
        <TextField label="District" {...text('district')} />
        <Select label="State" options={options(STATES)} {...pick('state')} />
        <TextField label="PIN code" inputMode="numeric" {...text('pin', number(6))} />
        <Logo value={f.schoolLogo} onChange={(schoolLogo) => set({ schoolLogo })} />
      </Part>
      <Part title="Administrator" note="The person who signs in for the school office.">
        <TextField label="Name" {...text('name')} />
        <TextField label="Email" type="email" autoCapitalize="none" spellCheck={false} help="They sign in with it." {...text('email')} />
        <PasswordField label={school ? 'New password' : 'Password'} autoComplete="new-password" help={school ? 'Leave it empty to keep the old one.' : 'At least 6 characters.'} {...text('password')} />
        <TextField label="First contact" {...text('contactPerson')} />
        <TextField label="Phone of the first contact" type="tel" placeholder="10 digits" {...text('phone', number(10))} />
        <TextField label="Second contact" {...text('secondaryContactPerson')} />
        <TextField label="Phone of the second contact" type="tel" placeholder="10 digits" {...text('secondaryContactPhone', number(10))} />
      </Part>
      <Part title="Classes and content">
        <Select label="Board" options={boards.forSchools.map((b) => ({ value: b.code, label: b.name }))} {...pick('board')} />
        <Select label="Language of teaching" options={options(MEDIUMS)} {...pick('medium')} />
        <Select label="First class" options={CLASSES} {...pick('classesFrom')} />
        <Select label="Last class" options={CLASSES} {...pick('classesTo')} />
        <label className="check whole"><input type="checkbox" checked={f.exclusive} onChange={(e) => set({ exclusive: e.target.checked })} />Asli Prep school: it also gets the IIT books</label>
        {f.exclusive && tracks.length > 0 && <div className="whole tracks">{classes.map((c) => <Choices key={c.value} many short label={c.label} options={tracks} value={f.tracks[c.value] ?? []} onChange={(v) => set({ tracks: { ...f.tracks, [c.value]: v } })} />)}</div>}
      </Part>
      <Card><Head title="What each role can open" /><RoleAccess value={access} onChange={(a) => { setAccess(a); setProblem(''); }} /></Card>
      <Part title="Students who pay themselves" note="Teachers and the school office never pay.">
        <label className="check whole"><input type="checkbox" checked={f.billing} onChange={(e) => set({ billing: e.target.checked })} />Each student needs a plan for the year</label>
        {f.billing && <>
          <Segment label="How they pay" showLabel options={[{ value: 'offline', label: 'At the school' }, { value: 'online', label: 'Online' }, { value: 'both', label: 'Both' }]} value={f.payment} onChange={(payment) => set({ payment })} />
          <TextField label="Price for a year, in rupees" inputMode="numeric" {...text('price', number(7))} />
          <TextField label="Free days before that" inputMode="numeric" {...text('trialDays', number(3))} />
        </>}
      </Part>
      <div className="form-end">
        {problem && <p className="problem" role="alert" tabIndex={-1}>{problem}</p>}
        <Button type="submit" busy={save.isPending}>{school ? 'Save' : 'Add the school'}</Button><Button look="plain" onClick={() => go(back)}>Cancel</Button>
      </div>
    </form>
  );
}

export default function EditSchool() {
  const { id } = useParams<{ id?: string }>(), { data, isError, refetch } = useSchools(), school = data?.find((s) => s.id === id);
  return (
    <Sheet back={id ? [`/super-admin/schools/${id}`, 'The school'] : ['/super-admin/schools', 'All schools']} title={id ? (school ? nameOf(school) : 'School') : 'New school'} note={id ? 'Change what is known about this school.' : 'A school and the person who runs it.'}>
      {!data ? <Card>{isError ? <Failed what="The schools" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the school" />}</Card>
        : id && !school ? <Card><Empty picture="people" title="This school is not here" text="It may have another address now. Look for it in the list of schools." /></Card>
          : <Form key={id ?? ''} school={school} taken={data.filter((s) => s.id !== id).map((s) => s.email.toLowerCase())} />}
    </Sheet>
  );
}
