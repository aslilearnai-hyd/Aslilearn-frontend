import { useEffect, useRef, useState, type FormEvent } from 'react';
import { CircleAlert } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { apiFetch } from '@/lib/api-config';
import { clearAuthData, hasAuthSession } from '@/lib/auth-utils';
import mark from '../assets/logo-mark.webp';
import { Button } from '../kit/basics';
import { TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { PasswordField } from '../kit/PasswordField';
import { HOME } from '../pages';
import { mailTo, SUPPORT } from '../shared/support';
import { enter } from './enter';
import { Side } from './Side';
import { login, remember, remembered } from './session';
import { loginEmail, mustPay, passwordError } from './rules';

/** Came here with Back or Forward: sign out for real, so Forward cannot open the portal again. */
function leaveSession() {
  const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  if (visit?.type !== 'back_forward' || !hasAuthSession()) return;
  void apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => null);
  clearAuthData();
}

export default function Login() {
  const [, go] = useLocation();
  const [known] = useState(remembered);
  const [name, setName] = useState(known ?? '');
  const [password, setPassword] = useState('');
  const [keep, setKeep] = useState(known !== null);
  const [wrong, setWrong] = useState<{ name?: string; password?: string; all?: string }>({});
  const [busy, setBusy] = useState(false), [forgot, setForgot] = useState(false);
  const nameBox = useRef<HTMLInputElement>(null);
  const passwordBox = useRef<HTMLInputElement>(null);
  useEffect(() => { document.title = 'Sign in, AsliLearn.ai'; leaveSession(); }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const typed = loginEmail(name);
    const bad = { name: 'error' in typed ? typed.error : undefined, password: passwordError(password) || undefined };
    setWrong(bad);
    if (bad.name) nameBox.current?.focus();
    else if (bad.password) passwordBox.current?.focus();
    if ('error' in typed || bad.password) return;
    setBusy(true);
    try {
      const user = await login(typed.email, password);
      remember(keep ? name.trim() : null);
      if (mustPay(user)) go('/auth/subscribe', { replace: true });
      else enter(() => go(HOME[user.role], { replace: true }));
    } catch (error) {
      setWrong({ all: (error as Error).message });
      setBusy(false);
      passwordBox.current?.focus();
    }
  }

  return (
    <main className="login">
      <Side title="Learn it, practise it, see how far you are." text="Lessons, homework, exams and Vidya, your study helper, in one place." />
      <form className="login-card" onSubmit={(e) => void submit(e)} noValidate>
        <Link href="/" className="login-logo"><img src={mark} alt="" />AsliLearn.ai</Link>
        <h1>Welcome back</h1>
        <p className="soft">Sign in to go on learning.</p>
        {wrong.all && <p className="login-wrong" role="alert"><CircleAlert aria-hidden="true" />{wrong.all}</p>}
        <TextField
          ref={nameBox} label="Email or student ID" name="email" value={name} onChange={(e) => setName(e.target.value)} error={wrong.name}
          autoComplete={keep ? 'username' : 'off'} autoCapitalize="none" spellCheck={false} inputMode="email" placeholder="name@school.com or 1724"
        />
        {/* "new-password": on a shared computer the browser must not fill in the last person */}
        <PasswordField ref={passwordBox} label="Password" name="password" value={password} onChange={(e) => setPassword(e.target.value)} error={wrong.password} autoComplete={keep ? 'current-password' : 'new-password'} />
        <div className="login-extra">
          <label className="check"><input type="checkbox" checked={keep} onChange={(e) => { setKeep(e.target.checked); if (!e.target.checked) remember(null); }} />Remember me</label>
          <Window open={forgot} onOpenChange={setForgot} title="A new password" trigger={<button type="button" className="link">Forgot password?</button>}><p>Your school office can give you a new one.</p><p>You have no school here? Write to <a className="link" href={mailTo('Password reset request')}>{SUPPORT}</a> from the email address of your account.</p></Window>
        </div>
        <Button type="submit" className="full" busy={busy}>{busy ? 'Signing in' : 'Sign in'}</Button>
        <p className="login-new">New here? <Link href="/auth/register" className="link">Create an account</Link></p>
      </form>
    </main>
  );
}
