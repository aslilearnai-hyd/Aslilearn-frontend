import { useState } from 'react';
import { Link } from 'wouter';
import { useSave } from '../data/save';
import { Button } from '../kit/basics';
import { TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { useTry } from '../kit/useTry';
import { longName } from '../shared/people';
import { CLASSES, SUBJECTS, USERS } from './data';
import type { ClassRow, Teacher } from './rules';
import { byNumber } from './subject-rules';

/** Everything that shows a class or counts its students. */
export const TOUCHED = [CLASSES, USERS, SUBJECTS, '/api/admin/teachers', '/api/admin/dashboard'];

/** A new class, or `old` with another number or section. Its students go along. */
export function ClassWindow({ old, classes, teachers, close, then }: {
  old?: ClassRow; classes: ClassRow[]; teachers: Teacher[]; close: () => void; then?: (id: string) => void;
}) {
  const [f, setForm] = useState({ classNumber: old?.classNumber ?? '', section: old?.section ?? (old ? '' : 'A') }), { show, go } = useTry();
  const save = useSave<typeof f, { data: { id: string } }>(old ? 'PUT' : 'POST', old ? `${CLASSES}/${old.id}` : CLASSES, TOUCHED);
  const body = { classNumber: f.classNumber.trim(), section: f.section.trim().toUpperCase() }, name = longName(body);
  const twice = classes.some((c) => c.id !== old?.id && c.classNumber === body.classNumber && c.section?.toUpperCase() === body.section);
  const lost = old && body.classNumber !== old.classNumber ? byNumber([old.classNumber, body.classNumber], teachers) : [];
  const send = () => go(() => save.run(body, old ? 'The class is changed' : `${name} is added`, (r) => { close(); then?.(r.data.id); }));
  return (
    <Window open onOpenChange={close} title={old ? `Change ${longName(old)}` : 'New class'} onSend={send}
      note={old ? 'Students, subjects and teachers stay in it.' : 'Then choose its subjects and put students in it.'}
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button type="submit" disabled={lost.length > 0}
        busy={save.busy}>{old ? 'Save' : 'Add the class'}</Button></>}>
      <div className="form-grid">
        <TextField label="Class" inputMode="numeric" value={f.classNumber}
          error={show(/^([1-9]|1[0-2])$/.test(body.classNumber) ? '' : 'A number from 1 to 12.')}
          onChange={(e) => setForm({ ...f, classNumber: e.target.value.replace(/\D/g, '').slice(0, 2) })} />
        <TextField label="Section" value={f.section} maxLength={3} onChange={(e) => setForm({ ...f, section: e.target.value })}
          error={show(!/^[A-Z0-9]{1,3}$/.test(body.section) ? 'One to three letters or numbers, like A or E1.' : twice ? `${name} is there already.` : '')} />
        <OldRecords teachers={lost} />
      </div>
    </Window>
  );
}

/** The server finds their class by its number, so with a new number they would get other students. */
export const OldRecords = ({ teachers }: { teachers: Teacher[] }) => teachers.length > 0 && (
  <p className="problem whole" role="alert">{teachers.map((t, i) => <span key={t._id}>{i > 0 && ', '}<Link href={`/admin/teachers/${t._id}`}
    className="link">{t.fullName}</Link></span>)}{' '}
    {teachers.length === 1 ? 'is' : 'are'} tied to a class only by its number and would get other students. First open the teacher, choose the classes under
    “Subjects and classes” and save. Then come back.</p>
);
