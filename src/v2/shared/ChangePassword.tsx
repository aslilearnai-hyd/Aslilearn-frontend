import { useState } from 'react';
import { useSend } from '../data/api';
import { useToast } from '@/hooks/use-toast';
import { Button, Card, Head } from '../kit/basics';
import { PasswordField } from '../kit/PasswordField';
import { passwordMistakes } from './password-rules';

/** The own password. The new one can be looked at, so nobody types it twice. The three offices have the same form, each at its own address. */
export function ChangePassword({ path }: { path: string }) {
  const [f, setF] = useState({ now: '', next: '' }), [tried, setTried] = useState(false), [refused, setRefused] = useState(''), { toast } = useToast(), send = useSend<{ currentPassword: string; newPassword: string; confirmPassword: string }>('POST', path);
  const wrong = passwordMistakes(f), show = (t: string) => (tried ? t : '');
  return (
    <Card>
      <Head title="Your password" note="Use one that you use nowhere else." />
      <form className="form-grid" noValidate onSubmit={(e) => {
        e.preventDefault(); setTried(true); setRefused(''); if (wrong.now || wrong.next) return;
        void send.mutateAsync({ currentPassword: f.now, newPassword: f.next, confirmPassword: f.next }).then(() => { setF({ now: '', next: '' }); setTried(false); toast({ title: 'Your password is changed', description: 'Use the new one the next time you sign in.' }); }, (x: Error) => setRefused(x.message));
      }}>
        <PasswordField label="Password now" autoComplete="current-password" value={f.now} error={show(wrong.now)} onChange={(e) => { setRefused(''); setF({ ...f, now: e.target.value }); }} />
        <PasswordField label="New password" autoComplete="new-password" help="At least 8 characters." value={f.next} error={show(wrong.next)} onChange={(e) => { setRefused(''); setF({ ...f, next: e.target.value }); }} />
        {refused && <p className="problem whole" role="alert">{refused}</p>}
        <div className="card-actions whole"><Button type="submit" busy={send.isPending}>Change the password</Button></div>
      </form>
    </Card>
  );
}
