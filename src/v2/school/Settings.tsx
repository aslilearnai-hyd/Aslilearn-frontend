import { useApi, useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { buttonClass, Card, Head } from '../kit/basics';
import { Failed, Loading } from '../kit/States';
import { ChangePassword } from '../shared/ChangePassword';
import { OwnDetails } from '../shared/OwnDetails';
import { mailTo, SUPPORT } from '../shared/support';

const ME = '/api/admin/me', SCHOOL = '/api/admin/school-settings';
type Me = { fullName: string; email: string; phone?: string };
type School = { schoolName: string; board: string; workingHours: string };
const phoneMistake = (t: string) => (!t || /^\d{10,15}$/.test(t.replace(/\D/g, '')) ? '' : 'A phone number has 10 to 15 digits.');

export default function Settings() {
  const me = useData<Me>(ME), at = useApi<{ settings: School }, School>(SCHOOL, { select: (r) => r.settings });
  const waiting = (q: { isError: boolean; refetch: () => unknown }, what: string) =>
    <Card>{q.isError ? <Failed what={what} onRetry={() => void q.refetch()} /> : <Loading rows={4} label={`Loading ${what.toLowerCase()}`} />}</Card>;
  return (
    <Sheet note="Your account and your school.">
      {!me.data ? waiting(me, 'Your details') : <OwnDetails path={ME} refresh={[ME, 'session']} note="AsliLearn can change the email you sign in with."
        fields={[
          { name: 'fullName', label: 'Name', value: me.data.fullName, autoComplete: 'name', wrong: (t) => (t ? '' : 'Write your name.') },
          { name: 'phone', label: 'Phone', value: me.data.phone ?? '', type: 'tel', autoComplete: 'tel', wrong: phoneMistake },
        ]} more={[['Email', me.data.email]]} />}
      {!at.data ? waiting(at, 'Your school') : <OwnDetails title="School details" method="PUT" path={SCHOOL} refresh={[SCHOOL, 'session']}
        note="AsliLearn sets the board, because all books and videos follow it. A new name shows for the
          office and for new students; the others keep the old one."
        fields={[
          { name: 'schoolName', label: 'Name of the school', value: at.data.schoolName, autoComplete: 'organization',
            wrong: (t) => (t ? '' : 'Write the name of the school.') },
          { name: 'workingHours', label: 'Working hours', value: at.data.workingHours, help: 'For example 8:40 AM to 4:25 PM.' },
        ]} more={[['Board', at.data.board]]} />}
      <ChangePassword path="/api/admin/change-password" />
      <Card><Head title="Help" note={`Write to ${SUPPORT}. For more seats, another email or a part that is switched off.`}><a className={buttonClass('plain')}
        href={mailTo('Question from our school')}>Write an email</a></Head></Card>
    </Sheet>
  );
}
