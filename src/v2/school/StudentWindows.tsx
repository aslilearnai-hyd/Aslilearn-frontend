import { useState } from 'react';
import { loginEmail } from '../auth/rules';
import { useSteps } from '../data/save';
import { Button } from '../kit/basics';
import { TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { PasswordField } from '../kit/PasswordField';
import { useTry } from '../kit/useTry';
import { plural } from '../lib/text';
import { goodPassword, PASSWORD_RULE } from '../shared/password-rules';
import { ClassSelect } from './ClassSelect';
import { DoMany } from './DoMany';
import { PeopleFile } from './PeopleFile';
import type { ClassRow, Pupil } from './rules';
import { look, removedWith, type NewStudent } from './student-file-rules';
import { addStudent, MOVED, moveTo } from './student-work';
import '../shared/office.css';

type Close = { close: () => void };
const LATER = { value: '', label: 'Without a class for now' };

export function AddStudent({ all, classes, classId, close, open }: Close & { /** Removed ones too. */ all: Pupil[]; classes: ClassRow[]; classId: string;
  open: (id: string) => void }) {
  const [f, setForm] = useState({ fullName: '', email: '', password: '', phone: '', classId }), set = (more: Partial<typeof f>) => setForm({ ...f, ...more });
  const { show, go } = useTry(), save = useSteps(addStudent, MOVED), [asked, setAsked] = useState('');
  const login = loginEmail(f.email.replace(/\s+/g, '')), email = 'email' in login ? login.email : '', back = removedWith(email, all), name = f.fullName.trim();
  const phone = f.phone.replace(/\D/g, ''), known = Boolean(back && asked === back._id);
  const send = () => go(() => {
    if (back && !known) { setAsked(back._id); return; }
    save.run({ ...f, fullName: name, email, phone, password: f.password.trim() },
      (r) => (r.but ? { title: `${name}: something is open`, description: r.but, variant: 'destructive' } : `${name} is in the school`),
      (r) => { close(); if (r.but) open(r.id); });
  });
  return (
    <Window open onOpenChange={close} title="New student" note="They sign in with the email and the password you write here." onSend={send}
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button type="submit"
        busy={save.busy}>{known ? 'Bring them back' : 'Add the student'}</Button></>}>
      <div className="form-grid">
        <TextField label="Name" value={f.fullName} error={show(name ? '' : 'Write the name.')} maxLength={120}
          onChange={(e) => set({ fullName: e.target.value })} />
        <TextField label="Email or student number" help="With a number like 1724 they sign in with 1724." value={f.email}
          error={show('error' in login ? login.error : '')}
          autoComplete="off" onChange={(e) => set({ email: e.target.value })} />
        <PasswordField label="First password" help={PASSWORD_RULE} autoComplete="new-password" value={f.password}
          error={show(goodPassword(f.password) ? '' : PASSWORD_RULE)}
          onChange={(e) => set({ password: e.target.value })} />
        <TextField label="Phone" help="Not needed." type="tel" value={f.phone} error={show(/^(\d{10})?$/.test(phone) ? '' : 'A phone number has 10 digits.')}
          onChange={(e) => set({ phone: e.target.value })} />
        <ClassSelect classes={classes} first={[LATER]} value={f.classId} onChange={(id) => set({ classId: id })} />
        {known && <p className="heed" role="alert">{back!.fullName} had this address and was removed. When you go on,
          that student comes back with all old results, and is called {name || 'as you write here'}. For somebody else choose another address.</p>}
      </div>
    </Window>
  );
}

export function MoveStudents({ pupils, classes, close, onDone }: Close & { pupils: Pupil[]; classes: ClassRow[]; onDone?: (done: Pupil[]) => void }) {
  const [to, setTo] = useState('');
  return (
    <DoMany title={pupils.length === 1 ? `Move ${pupils[0].fullName}` : `Move ${plural(pupils.length, 'student')}`} yes="Move"
      note="They get the subjects of the new class in place of the ones they have." items={pupils} name={(p) => p.fullName} work={(p) => moveTo(p._id, to)}
      ready={Boolean(to)} refresh={MOVED} said={(n) => `${plural(n, 'student')} moved`} close={close} onDone={onDone}>
      <ClassSelect label="To which class?" classes={classes} value={to} onChange={setTo} />
    </DoMany>
  );
}

const EXAMPLE = [['name', 'email', 'classnumber', 'section', 'phone', 'password'], ['Asha Rao', 'asha.rao@example.com', '8', 'A', '9876543210', 'FirstPass1'],
  ['Ravi Kumar', '1724', '8', 'B', '', 'FirstPass2']];

/** `free`: seats, or nothing without a limit. */
export function StudentsFile({ all, classes, free, close }: Close & { all: Pupil[]; classes: ClassRow[]; free?: number }) {
  return (
    <PeopleFile<NewStudent> who="student" example={EXAMPLE} look={(rows) => look(rows, all, classes)} free={free} work={addStudent} refresh={MOVED}
      close={close} found={(ready) => {
      const again = ready.filter((s) => s.old);
      return <>
        <p>{[...new Set(ready.map((s) => s.className))].map((c) => `${ready.filter((s) => s.className === c).length} in ${c}`).join(', ')}</p>
        <p>They sign in as {ready.slice(0, 3).map((s) => s.email).join(', ')}{ready.length > 3 && ' and so on'}.</p>
        {again.length > 0 && <><p><b>These addresses belong to removed students, who come back with their old results:</b></p>
          <ul className="plain-list">{again.map((s) => <li key={s.line}>Line {s.line}, {s.fullName}: before it was {s.old}</li>)}</ul></>}
      </>;
    }} />
  );
}
