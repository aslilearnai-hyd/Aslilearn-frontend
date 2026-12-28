import { subjectDisplayLabel } from '../../lib/subject-names.ts';
import type { Teacher } from './rules';
import { goodPassword, PASSWORD_RULE } from '../shared/password-rules.ts';
import { loginOf } from './student-file-rules.ts';
import { linesOf, plain, type FileLook } from './table-rules.ts';

export type NewTeacher = { fullName: string; email: string; password: string; phone: string; department: string; qualifications: string; subjects: string[] };
export type TeacherLine = NewTeacher & { line: number };

const NAMES: Record<string, string[]> = {
  name: ['name', 'fullname', 'teachername', 'teacher'], email: ['email', 'emailid'], password: ['password'], phone: ['phone', 'phonenumber', 'mobile'],
  department: ['department'], qualifications: ['qualifications', 'qualification'], subjects: ['subjects', 'subject'],
};
const NEEDED: [string, string][] = [['name', 'name'], ['email', 'email'], ['password', 'password'], ['phone', 'phone'], ['subjects', 'subjects']];

/** What the server asks of the phone of a teacher. The same for a form and a file. */
export const phoneOk = (t: string) => /^\d{10,15}$/.test(t.replace(/[\s()+.-]/g, ''));
export const phoneOf = (t: string) => `${t.trim().startsWith('+') ? '+' : ''}${t.replace(/\D/g, '')}`;

/** Reads the table before anything is sent. The subjects by the names the screens show, or as people shorten them: Maths, SST. */
export function lookTeachers(table: string[][], here: Teacher[], subjects: { _id: string; title: string }[]): FileLook<TeacherLine> | string {
  const lines = linesOf(table, NAMES, NEEDED, 'teachers');
  if (typeof lines === 'string') return lines;
  const known = new Set(here.map((t) => t.email.toLowerCase())), seen = new Set<string>(), result: FileLook<TeacherLine> = { ready: [], wrong: [] };
  for (const { line, get } of lines) {
    const fullName = get('name'), email = loginOf(get('email')), password = get('password'),
      typed = get('subjects').split(/[,;|]/).map((t) => t.trim()).filter(Boolean);
    const found = typed.map((t) => subjects.find((s) => [t, subjectDisplayLabel(t)].some((n) => plain(n) === plain(s.title)))),
      strange = typed.filter((_, i) => !found[i]);
    const why = !fullName ? 'The name is missing.' : !email ? 'The email is missing or not right.' : seen.has(email) ? 'This email stands twice in the file.'
      : known.has(email) ? 'Is in the school already.' : !goodPassword(password) ? `The password: ${PASSWORD_RULE.toLowerCase()}` : !phoneOk(get('phone'))
        ? 'The phone number needs 10 to 15 digits.'
      : !typed.length ? 'The subjects are missing.' : strange.length ? `Your school has no subject ${strange.join(', ')}.` : '';
    seen.add(email);
    if (why) { result.wrong.push({ line, name: fullName || get('email'), why }); continue; }
    result.ready.push({ line, fullName, email, password, phone: phoneOf(get('phone')), department: get('department') || found[0]!.title,
      qualifications: get('qualifications'),
      subjects: [...new Set(found.map((s) => s!._id))] });
  }
  return result;
}
