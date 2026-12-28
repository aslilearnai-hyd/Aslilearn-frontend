/** What is wrong with a whole address. One rule for sign-in and sign-up, so nobody can sign up with an address that sign-in refuses. */
export function emailError(email: string) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Write a whole email address, like name@example.com.';
  return /\.(con|cpm|comm|coom|vom|xom)$/.test(email) ? 'The end of this email looks mistyped. Did you mean .com?' : '';
}

/** What was typed in the first field: an e-mail address, or a bare student ID (1724 signs in as 1724@example.com). */
export function loginEmail(typed: string): { email: string } | { error: string } {
  const text = typed.trim().toLowerCase();
  if (!text) return { error: 'Type your email or student ID.' };
  const email = /^[a-z0-9._+-]+$/.test(text) ? `${text}@example.com` : text;
  const error = emailError(email);
  if (error.startsWith('Write')) return { error: 'This is not an email like name@school.com or a student ID like 1724.' };
  return error ? { error } : { email };
}

/** Blanks around it do not count: the server cuts them off at sign-in. */
export const passwordError = (password: string) => (!password.trim() ? 'Type your password.' : password.trim().length < 6 ? 'The password has at least 6 characters.' : '');

type Paying = { role: string; paymentRequired?: boolean; isIndividualAccount?: boolean; isSchoolManagedSubscription?: boolean };
/** Pays for the own account: without a school, or as a student whose school lets them pay alone. Platform admins never pay. */
export const paysAlone = (u: Paying) => u.role !== 'super-admin' && Boolean(u.isIndividualAccount || u.isSchoolManagedSubscription);
/** The trial or the paid time is over, and this account pays for itself. */
export const mustPay = (u: Paying) => paysAlone(u) && Boolean(u.paymentRequired);
