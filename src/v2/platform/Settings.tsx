import { useUser } from '../data/session';
import { Sheet } from '../frame/Frame';
import { Card, Head } from '../kit/basics';
import { ChangePassword } from '../shared/ChangePassword';
import { Facts } from '../shared/Facts';
import '../shared/office.css';

export default function Settings() {
  const user = useUser();
  return (
    <Sheet note="Your own account.">
      <Card><Head title="Your account" /><Facts items={[['Name', user.fullName], ['Email', user.email], ['Role', 'Platform admin']]} /></Card>
      <ChangePassword path="/api/super-admin/change-password" />
    </Sheet>
  );
}
