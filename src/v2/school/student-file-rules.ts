import { loginEmail } from '../auth/rules.ts';
import { goodPassword, PASSWORD_RULE } from '../shared/password-rules.ts';
import { shortName } from '../shared/people.ts';
import type { Pupil } from './rules';
import { linesOf, plain, type FileLook } from './table-rules.ts';

type Class = { id: string; classNumber: string; section?: string };
export type NewStudent = { line: number; fullName: string; email: string; password: string; phone: string; classId: string; className: string;
  /** The name of the removed student who comes back with this address. */ old?: string };
export type Look = FileLook<NewStudent>;

const NAMES: Record<string, string[]> = {
  name: ['name', 'fullname', 'studentname', 'student'], email: ['email', 'emailid'],
  id: ['studentid', 'admissionno', 'admissionnumber', 'rollno', 'rollnumber'],
  cls: ['classnumber', 'class', 'grade'], section: ['section'], phone: ['phone', 'phonenumber', 'mobile'], password: ['password'],
};
const NEEDED: [string, string][] = [['name', 'name'], ['email id', 'email'], ['cls', 'classnumber'], ['password', 'password']];
const classKey = (t: string) => plain(t.replace(/^\s*(class|grade)\b/i, ''));

/** The address somebody signs in with, by the same rule as the sign-in page: what that page refuses must not be saved here. '' when it is not right. */
export const loginOf = (typed: string) => { const r = loginEmail(typed.replace(/\s+/g, '')); return 'email' in r ? r.email : ''; };

/** Which class is meant. The words tell what is wrong when it is not clear. */
export function classFor(number: string, section: string, classes: Class[]): Class | string {
  const typed = classKey(number), sec = plain(section), same = classes.filter((c) => plain(c.classNumber) === typed),
    whole = (c: Class) => plain(shortName(c)) === typed;
  if (!typed) return 'The class is missing.';
  // number and section in two columns, or both in the first one. 11 can be class 11 or class 1, section 1: then nobody guesses
  const fits = sec ? classes.filter((c) => plain(c.section ?? '') === sec && (plain(c.classNumber) === typed || whole(c)))
    : [...new Set([...same, ...classes.filter(whole)])];
  if (fits.length === 1) return fits[0];
  if (!sec && fits.length) return `The section is not clear. It can be ${fits.map(shortName).join(' or ')}. Write class and section in two columns.`;
  return `There is no class ${classKey(`${number}${section}`).toUpperCase()}. Add the class first, or correct the file.`;
}

/** Who was removed and comes back when somebody is added with this address: the server wakes the old record, with its results. */
export const removedWith = (email: string, all: Pupil[]) => all.find((p) => p.deletedAt && p.email.toLowerCase() === email);

/** Reads the table before anything is sent. `all`: every student of the school, removed ones too. A text: the whole file cannot be used. */
export function look(table: string[][], all: Pupil[], classes: Class[]): Look | string {
  const lines = linesOf(table, NAMES, NEEDED, 'students');
  if (typeof lines === 'string') return lines;
  const known = new Map(all.map((p) => [p.email.toLowerCase(), p])), seen = new Set<string>(), result: Look = { ready: [], wrong: [] };
  for (const { line, get } of lines) {
    const fullName = get('name'), email = loginOf(get('email') || get('id')), password = get('password'), phone = get('phone').replace(/\D/g, '');
    const cls = classFor(get('cls'), get('section'), classes), old = known.get(email);
    const why = !fullName ? 'The name is missing.' : !email ? 'The email is missing or not right.' : seen.has(email) ? 'This email stands twice in the file.'
      : old && !old.deletedAt ? 'Is in the school already.' : !goodPassword(password) ? `The password: ${PASSWORD_RULE.toLowerCase()}`
      : phone && phone.length !== 10 ? 'A phone number has 10 digits.' : typeof cls === 'string' ? cls : '';
    seen.add(email);
    if (why || typeof cls === 'string') result.wrong.push({ line, name: fullName || get('email') || get('id'), why });
    else result.ready.push({ line, fullName, email, password, phone, classId: cls.id, className: shortName(cls), old: old?.fullName });
  }
  return result;
}
