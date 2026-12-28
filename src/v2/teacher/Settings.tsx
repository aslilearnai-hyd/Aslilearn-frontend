import { subjectDisplayLabel } from '@/lib/subject-names';
import { useUser } from '../data/session';
import { Sheet } from '../frame/Frame';
import { Card } from '../kit/basics';
import { Failed, Loading } from '../kit/States';
import { ChangePassword } from '../shared/ChangePassword';
import { OwnDetails } from '../shared/OwnDetails';
import { ME, useMe } from './data';

const phoneMistake = (t: string) => (!t || /^\d{7,15}$/.test(t.replace(/\D/g, '')) ? '' : 'A phone number has 7 to 15 digits.');

export default function Settings() {
  const { data: me, isError, refetch } = useMe(), alone = useUser().isIndividualAccount;
  return (
    <Sheet note="Your details and your password.">
      {!me ? <Card>{isError ? <Failed what="Your details" onRetry={() => void refetch()} /> : <Loading rows={5} label="Loading your details" />}</Card> : (
        <OwnDetails path={ME} refresh={[ME, 'session']} note={alone ? undefined : 'Your school sets the email and the subjects.'}
          fields={[
            { name: 'fullName', label: 'Name', value: me.fullName, autoComplete: 'name', wrong: (t) => (t.length < 2 ? 'Write your name.' : '') },
            { name: 'phone', label: 'Phone', value: me.phone, type: 'tel', autoComplete: 'tel', wrong: phoneMistake },
            { name: 'department', label: 'Department', value: me.department, help: 'For example Science.' },
            { name: 'qualifications', label: 'Qualifications', value: me.qualifications, help: 'For example M.Sc., B.Ed.' },
          ]}
          more={[['Email', me.email], ['School', me.schoolName], ['Subjects', me.subjects.map((s) => subjectDisplayLabel(s.name)).join(', ')]]} />
      )}
      <ChangePassword path="/api/teacher/change-password" />
    </Sheet>
  );
}
