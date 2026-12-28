import { createContext, useContext } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-config';
import { tryRefreshOnce } from '@/lib/auth-fetch-interceptor';
import { clearAuthData, getUser, hasAuthSession, setUser } from '@/lib/auth-utils';
import { classWords } from '../lib/text';
import type { Role } from '../pages';

type Used = { used: number; limit: number; remaining: number | null };
export type User = {
  _id: string; email: string; fullName: string; role: Role; phone?: string; targetExam?: string; profilePhoto?: string; board?: string; curriculumBoard?: string;
  classNumber?: string; section?: string; assignedClass?: { classNumber?: string; section?: string };
  schoolName?: string; schoolLogo?: string; assignedAdmin?: { schoolName?: string; schoolLogo?: string; isAsliPrepExclusive?: boolean; iitCategories?: string[]; board?: string; curriculumBoard?: string };
  portalFeatures?: string[]; vidyaEnabled?: boolean; isAsliPrepExclusive?: boolean;
  isIndividualAccount?: boolean; isSchoolManagedSubscription?: boolean; paymentRequired?: boolean; canSubscribeEarly?: boolean;
  iitCategories?: string[];
  trialActive?: boolean; trialDaysLeft?: number | null; subscriptionStatus?: string;
  /** How much of the free trial is used. `applies` is false for everybody else. */
  trialUsage?: { applies: boolean; vidyaChat: Used; generations: Used & { resetsAt?: string | null } };
};

/** Who is signed in. One request for the guard, the trial check and the frame together. `null` = nobody. */
async function loadUser(): Promise<User | null> {
  let res = await apiFetch('/api/auth/me');
  // The short key ends after 2 hours, the long one after 30 days. For this address the shared fetch does not renew it.
  if (res.status === 401 && await tryRefreshOnce()) res = await apiFetch('/api/auth/me');
  if (res.status === 401 || res.status === 403) return null;
  if (!res.ok) throw new Error(`auth/me answered ${res.status}`);
  const { user } = await res.json() as { user: User };
  setUser(user); // the old screens read it from the browser store
  return user;
}

export const useSession = () =>
  useQuery<User | null>({
    queryKey: ['v2', 'session'],
    queryFn: loadUser,
    // Known from the last visit: show the screen at once and check again behind it.
    initialData: () => (hasAuthSession() ? (getUser() as User | null) ?? undefined : undefined),
    initialDataUpdatedAt: 0,
  });

/** The person the guard (App.tsx) let in. Not read from the store: signing out empties that while the screen still stands for a moment. */
export const UserContext = createContext<User | null>(null);
/** For screens behind the guard, where somebody is always signed in. */
export const useUser = () => useContext(UserContext)!;

export const school = (u: User) => ({ name: u.assignedAdmin?.schoolName || u.schoolName || '', logo: u.assignedAdmin?.schoolLogo || u.schoolLogo || '' });
/** The class of a student. The server keeps a number at a teacher without a school too: that is not their class. */
export const className = (u: User) => {
  if (u.role !== 'student') return '';
  const number = u.assignedClass?.classNumber ?? u.classNumber;
  return number && number !== 'Unassigned' ? `${classWords(number)}${u.assignedClass?.section ?? u.section ?? ''}` : '';
};
export const firstName = (u: User) => u.fullName.trim().split(/\s+/)[0];

/** Forget the person in this browser. A fresh page load, so nothing of them stays in memory and Back does not open the portal. */
export function leave() {
  clearAuthData();
  window.location.replace('/signin');
}
export async function signOut() {
  await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => null); // sign out here even when the server is away
  leave();
}
