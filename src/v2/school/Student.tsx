import { useState } from 'react';
import { Link, useLocation, useParams } from 'wouter';
import { useSave } from '../data/save';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, Chip, Head } from '../kit/basics';
import { PasswordField } from '../kit/PasswordField';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { useTry } from '../kit/useTry';
import { dayWords } from '../lib/dates';
import { goodPassword, PASSWORD_RULE } from '../shared/password-rules';
import { OwnDetails } from '../shared/OwnDetails';
import { isActive, longName } from '../shared/people';
import { useClasses, usePupils, USERS } from './data';
import type { Pupil } from './rules';
import { MoveStudents } from './StudentWindows';
import { MOVED } from './student-work';
import '../shared/office.css';

const LIST = '/admin/students', BACK: [string, string] = [LIST, 'Students'];

function NewPassword({ pupil, close }: { pupil: Pupil; close: () => void }) {
  const [typed, setTyped] = useState(''), { show, go } = useTry(), save = useSave<{ password: string }>('PUT', `${USERS}/${pupil._id}`, []);
  return (
    <Window open onOpenChange={close} title={`New password for ${pupil.fullName}`} note="The old one stops working at once. Tell the student the new one."
      onSend={() => go(() => save.run({ password: typed.trim() }, 'The new password is set', close))}
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button type="submit" busy={save.busy}>Set the password</Button></>}>
      <PasswordField label="New password" help={PASSWORD_RULE} autoComplete="new-password" value={typed} error={show(goodPassword(typed) ? '' : PASSWORD_RULE)}
        onChange={(e) => setTyped(e.target.value)} />
    </Window>
  );
}

export default function Student() {
  const { id = '' } = useParams<{ id: string }>(), { pupils, failed, retry } = usePupils(), c = useClasses(),
    [open, setOpen] = useState<'move' | 'password'>(), [, go] = useLocation();
  const on = useSave<{ isActive: boolean }>('PUT', `${USERS}/${id}`, MOVED), gone = useSave<void>('DELETE', `/api/admin/students/${id}`, MOVED);
  const p = pupils?.find((x) => x._id === id);
  if (!p || !c.classes) {
    return (
      <Sheet title="Student" back={BACK}><Card>
        {failed || c.failed ? <Failed what="The student" onRetry={() => { retry(); c.retry(); }} /> : pupils && !p
          ? <Empty picture="people" title="This student is not here" text="They may have been removed. AsliLearn can bring a removed student back." />
            : <Loading rows={5} label="Loading the student" />}
      </Card></Sheet>
    );
  }
  const cls = c.classes.find((x) => x.id === p.assignedClass), active = isActive(p);
  return (
    <Sheet title={p.fullName} note={cls ? longName(cls) : 'Without a class'} back={BACK} actions={!active && <Chip tone="warn">Switched off</Chip>}>
      <OwnDetails title="Details" method="PUT" path={`${USERS}/${id}`} refresh={[USERS]} fields={[
        { name: 'fullName', label: 'Name', value: p.fullName, wrong: (t) => (t ? '' : 'Write the name.') },
        { name: 'phone', label: 'Phone', value: p.phone ?? '', type: 'tel', clean: (t) => t.replace(/\D/g, ''),
          wrong: (t) => (/^(\d{10})?$/.test(t.replace(/\D/g, '')) ? '' : 'A phone number has 10 digits.') },
      ]} more={[['Email', p.email], ['Last sign-in', dayWords(p.lastLogin, 'Never')], ['Added', dayWords(p.createdAt, '')]]} />
      <Card>
        <Head title="Class and account" note={cls ? `In ${longName(cls)}. The class gives them their subjects.`
          : 'Without a class they see no lessons, exams or homework.'} />
        <div className="two">
          <Button look={cls ? 'plain' : 'main'} onClick={() => setOpen('move')}>{cls ? 'Move to another class' : 'Put in a class'}</Button>
          <Button look="plain" onClick={() => setOpen('password')}>New password</Button>
          {active ? <Sure safe trigger={<Button look="plain">Switch off</Button>} title={`Switch off ${p.fullName}?`}
            note="They cannot sign in until you switch them on again. Everything is kept."
            yes="Switch off" busy={on.busy} run={(done) => on.run({ isActive: false }, `${p.fullName} is switched off`, done)} />
            : <Button look="plain" busy={on.busy} onClick={() => on.run({ isActive: true }, `${p.fullName} can sign in again`)}>Switch on</Button>}
          <Sure trigger={<Button look="quiet">Remove from the school</Button>} title={`Remove ${p.fullName}?`} yes="Remove" busy={gone.busy}
            note="They cannot sign in any more. Their results are kept, and AsliLearn can bring them back."
            run={(done) => gone.run(undefined, `${p.fullName} is removed`, () => { done(); go(LIST, { replace: true }); })} />
        </div>
      </Card>
      <Card><Head title="Report" note="What their exams say: strong and weak subjects, and what to do next. You can send it to the student.">
        <Link href={`/admin/students/${id}/report`} className={buttonClass('plain')}>See the report</Link></Head></Card>
      {open === 'move' && <MoveStudents pupils={[p]} classes={c.classes.filter((x) => x.id !== cls?.id)} close={() => setOpen(undefined)} />}
      {open === 'password' && <NewPassword pupil={p} close={() => setOpen(undefined)} />}
    </Sheet>
  );
}
