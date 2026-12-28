import { apiFetch } from '@/lib/api-config';
import { setAuthToken, setUser } from '@/lib/auth-utils';
import { prepareClientForNewLogin } from '@/lib/client-cache-reset';
import type { User } from '../data/session';

type Answer = { message?: string; errors?: string[]; token?: string; refreshToken?: string; user?: User };
const WAIT_MS = 25_000;
const RETRY_MS = 1_200;
function send(email: string, password: string) {
  const stop = new AbortController(); // AbortSignal.timeout is missing in Safari 15 and Chrome 102
  const timer = setTimeout(() => stop.abort(), WAIT_MS);
  return apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }), signal: stop.signal }).finally(() => clearTimeout(timer));
}

/** Signs in and fills the browser store that old and new screens share. Throws an Error with a message for the user. */
export async function login(email: string, password: string): Promise<User> {
  let res: Response;
  try {
    // fetch() throws a TypeError only when the server was not reached: one more try helps with a short break
    res = await send(email, password).catch(async (e) => {
      if (!(e instanceof TypeError)) throw e;
      await new Promise((r) => setTimeout(r, RETRY_MS));
      return send(email, password);
    });
  } catch (e) {
    throw new Error(e instanceof TypeError
      ? 'The server cannot be reached. Check your internet connection and try again.'
      : 'The server did not answer in time. Try again in a minute.');
  }
  const data: Answer | null = await res.json().catch(() => null);
  if (!data) throw new Error(res.status === 503 ? 'The server is starting. Wait a few seconds and try again.' : `The server answered with an error (${res.status}). Try again.`);
  if (/invalid credentials/i.test(data.message ?? '')) throw new Error('Email or password is not right. Check both and try again.');
  if (!res.ok || !data.user || !data.token) throw new Error(data.errors?.[0] || data.message || 'Sign in did not work. Check your email and password.');
  prepareClientForNewLogin(); // nothing of the last person may show
  setAuthToken(data.token, data.refreshToken);
  setUser(data.user);
  localStorage.setItem('userRole', data.user.role);
  localStorage.setItem('userEmail', data.user.email);
  return data.user;
}

const REMEMBER = 'aslilearn_remember_me';
const EMAIL = 'aslilearn_remembered_email';
/** Only the email is kept, never the password. */
export const remembered = () => (localStorage.getItem(REMEMBER) === '1' ? localStorage.getItem(EMAIL) ?? '' : null);
export function remember(email: string | null) {
  if (email === null) { localStorage.removeItem(REMEMBER); localStorage.removeItem(EMAIL); return; }
  localStorage.setItem(REMEMBER, '1');
  localStorage.setItem(EMAIL, email);
}
