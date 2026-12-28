import { useState } from 'react';
import { loginEmail } from '../auth/rules';
import { useSave, useSteps } from '../data/save';
import { Button } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { PasswordField } from '../kit/PasswordField';
import { useTry } from '../kit/useTry';
import { goodPassword, PASSWORD_RULE } from '../shared/password-rules';
import { longName, shortName } from '../shared/people';
import { TEACHERS } from './data';
import { PeopleFile } from './PeopleFile';
import { isFinished, type ClassRow, type Teacher } from './rules';
import { holds, looseClasses, plan, planBody, type Subject } from './subject-rules';
import { lookTeachers, phoneOf, phoneOk, type TeacherLine } from './teacher-file-rules';
import { addTeacher, TAUGHT } from './teacher-work';
import '../shared/office.css';

type Close = { close: () => void };
export const asChoices = (subjects: Subject[]) => subjects.map((s) => ({ value: s._id, title: s.title }));

export function AddTeacher({ subjects, close, then }: Close & { subjects: Subject[]; then: (id: string) => void }) {
  const [f, setForm] = useState({ fullName: '', email: '', password: '', phone: '', department: '', qualifications: '', subjects: [] as string[] });
  const set = (more: Partial<typeof f>) => setForm({ ...f, ...more }), { show, go } = useTry(), save = useSteps(addTeacher, TAUGHT);
  const login = loginEmail(f.email.replace(/\s+/g, '')), name = f.fullName.trim(), first = subjects.find((s) => s._id === f.subjects[0])?.title;
  const send = () => go(() => save.run({ ...f, fullName: name, email: 'email' in login ? login.email : '', password: f.password.trim(), phone: phoneOf(f.phone),
    qualifications: f.qualifications.trim(), department: f.department.trim() || first! }, `${name} is in the school`,
      ({ data }) => { close(); then(data.id); }));
  return (
    <Window open side onOpenChange={close} title="New teacher"
      note="They sign in with the email and the password you write here. Next you choose the classes." onSend={send}
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button type="submit" busy={save.busy}>Add the teacher</Button></>}>
      <div className="long-form">
        <TextField label="Name" value={f.fullName} error={show(name ? '' : 'Write the name.')} maxLength={120}
          onChange={(e) => set({ fullName: e.target.value })} />
        <TextField label="Email" value={f.email} error={show('error' in login ? login.error : '')} autoComplete="off"
          onChange={(e) => set({ email: e.target.value })} />
        <PasswordField label="First password" help={PASSWORD_RULE} autoComplete="new-password" value={f.password}
          error={show(goodPassword(f.password) ? '' : PASSWORD_RULE)}
          onChange={(e) => set({ password: e.target.value })} />
        <TextField label="Phone" help="Not needed." type="tel" value={f.phone} error={show(phoneOk(f.phone) ? '' : 'A phone number with 10 to 15 digits.')}
          onChange={(e) => set({ phone: e.target.value })} />
        <Choices many short label="Subjects" value={f.subjects} error={show(f.subjects.length ? '' : 'Choose at least one subject.')}
          onChange={(v) => set({ subjects: v })} options={asChoices(subjects)} />
        <TextField label="Department" help={first ? `Without one it is ${first}.` : 'Not needed.'} value={f.department}
          onChange={(e) => set({ department: e.target.value })} />
        <TextField label="Qualifications" help="Not needed." value={f.qualifications} onChange={(e) => set({ qualifications: e.target.value })} />
      </div>
    </Window>
  );
}

/** Subjects and classes are saved in one call: saved one by one, the server takes away classes on the way. */
export function Teaching({ teacher, subjects, classes, close }: Close & { teacher: Teacher; subjects: Subject[]; classes: ClassRow[] }) {
  const [to, setTo] = useState(() => plan(teacher, subjects)), { show, go } = useTry(), on = subjects.filter((s) => to[s._id]),
    loose = looseClasses(teacher, classes);
  const body = planBody(teacher, to, subjects, classes), save = useSave<typeof body>('POST', `${TEACHERS}/${teacher._id}/assign-subjects`, TAUGHT);
  const lost = loose.filter((c) => !body.assignments.some((a) => a.classId === c.id)), missing = body.subjectIds.length ? '' : 'Choose at least one subject.';
  return (
    <Window open side onOpenChange={close} title={`What ${teacher.fullName} teaches`} note="First the subjects, then the classes for each of them."
      onSend={() => go(() => save.run(body, 'Subjects and classes are saved', close))}
      footer={<><Button look="plain" onClick={close}>Cancel</Button>
        <Button type="submit" busy={save.busy}>Save</Button></>}>
      <div className="part">
        <Choices many short label="Subjects" error={show(missing)} value={on.map((s) => s._id)}
          options={asChoices(subjects)}
          onChange={(ids) => setTo(Object.fromEntries(ids.map((id) => [id, to[id] ?? []])))} />
      </div>
      {on.map((s) => {
        const without = classes.filter((c) => to[s._id].includes(c.id) && !holds(c, s));
        return <div key={s._id} className="part">
          <Choices many short label={`Classes for ${s.title}`} value={to[s._id]} onChange={(ids) => setTo({ ...to, [s._id]: ids })}
            options={classes.filter((c) => !isFinished(c) || to[s._id].includes(c.id)).map((c) => ({ value: c.id, title: shortName(c) }))} />
          {without.length > 0 && <p className="soft">{without.map(longName).join(', ')} {without.length === 1 ? 'does'
            : 'do'} not have this subject yet. Give it on the page of the class.</p>}
        </div>;
      })}
      {lost.length > 0 && <p className="problem">{teacher.fullName} also has {lost.map(longName).join(', ')}, but for no subject. When you save,
        {lost.length === 1 ? 'this class is' : 'these classes are'} taken away. To keep {lost.length === 1 ? 'it' : 'them'},
          choose {lost.length === 1 ? 'it' : 'them'} for a subject above.</p>}
    </Window>
  );
}

const EXAMPLE = [['name', 'email', 'password', 'phone', 'department', 'qualifications', 'subjects'],
  ['Asha Rao', 'asha.rao@example.com', 'FirstPass1', '9876543210', 'Science', 'M.Sc., B.Ed.', 'Physics; Chemistry']];

export const TeachersFile = ({ here, subjects, free, close }: Close & { here: Teacher[]; subjects: Subject[]; free?: number }) => (
  <PeopleFile<TeacherLine> who="teacher" example={EXAMPLE} look={(rows) => lookTeachers(rows, here, subjects)} free={free} work={addTeacher}
    refresh={TAUGHT} close={close}
    found={() => <p>Classes are chosen after that, on the page of each teacher.</p>} />
);
