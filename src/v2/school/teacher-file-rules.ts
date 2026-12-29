import { subjectDisplayLabel } from '../../lib/subject-names.ts';
import type { Teacher } from './rules';
import { goodPassword, PASSWORD_RULE } from '../shared/password-rules.ts';
import { loginOf } from './student-file-rules.ts';
import { linesOf, plain, type FileLook } from './table-rules.ts';

export type NewTeacher = { fullName: string; email: string; password: string; phone: string; department: string; qualifications: string; subjects: string[] };
export type TeacherLine = NewTeacher & { line: number };

const NAMES: Record<string, string[]> = {
  name: ['name', 'fullname', 'teachername', 'teacher'], email: ['email', 'emailid'], password: ['password'], phone: ['phone', 'phonenumber', 'mobile'],
  department: ['department', 'dept'], qualifications: ['qualifications', 'qualification'], subjects: ['subjects', 'subject'],
};
const NEEDED: [string, string][] = [['name', 'name'], ['email', 'email'], ['password', 'password'], ['subjects', 'subjects']];

/** A teacher needs no phone. One that is written must be right. The same for a form and a file. */
export const phoneOk = (t: string) => /^(\d{10,15})?$/.test(t.replace(/[\s()+.-]/g, ''));
export const phoneOf = (t: string) => { const d = t.replace(/\D/g, ''); return d && t.trim().startsWith('+') ? `+${d}` : d; };

/** People write "maths, physics" without quotes, and a comma starts a new cell. So what a line has more than the first line belongs to the subjects.
  `joined`: the lines where that was done. */
function subjectsTogether(all: string[][]) {
  const first = all.findIndex((cells) => cells.some((c) => c.trim())), head = all[first] ?? [],
    wide = head.findLastIndex((h) => h.trim()) + 1, at = head.findIndex((h) => NAMES.subjects.includes(plain(h))), joined = new Set<number>();
  const table = all.map((cells, i) => {
    // empty cells count too: the columns after the subjects may be empty. An Excel file fills up its first line with empty ones
    const more = Math.max(cells.length - head.length, cells.findLastIndex((c) => c.trim()) + 1 - wide);
    if (i <= first || at < 0 || more <= 0) return cells;
    joined.add(i + 1);
    return [...cells.slice(0, at), cells.slice(at, at + more + 1).join(','), ...cells.slice(at + more + 1)];
  });
  return { table, joined };
}

/** Reads the table before anything is sent. The subjects by the names the screens show, or as people shorten them: Maths, SST. */
export function lookTeachers(table: string[][], here: Teacher[], subjects: { _id: string; title: string }[]): FileLook<TeacherLine> | string {
  const { table: rows, joined } = subjectsTogether(table), lines = linesOf(rows, NAMES, NEEDED, 'teachers');
  if (typeof lines === 'string') return lines;
  const known = new Set(here.map((t) => t.email.toLowerCase())), seen = new Set<string>(), result: FileLook<TeacherLine> = { ready: [], wrong: [] };
  for (const { line, get } of lines) {
    const fullName = get('name'), email = loginOf(get('email')), password = get('password'),
      typed = get('subjects').split(/[,;|]/).map((t) => t.trim()).filter(Boolean);
    // the subject itself, or else the ones for IIT: "Physics IIT Alpha" when somebody writes physics, "physics alpha" or "physics IIT"
    const fits = typed.map((t) => {
      const named = (text: string, title: string) => [text, subjectDisplayLabel(text)].some((n) => plain(n) === plain(title)),
        same = subjects.filter((s) => named(t, s.title)
          || (/ IIT$/.test(s.title) && /\biit\b/i.test(t) && named(t.replace(/\biit\b/i, ''), s.title.slice(0, -4))));
      return same.length ? same.slice(0, 1) : subjects.filter((s) => {
        const [, name, track] = s.title.match(/^(.*?) IIT\b ?(.*)$/) ?? [], words = t.split(/[^\p{L}\p{N}]+/u);
        return name && named(words.filter((w) => !/^(iit|neet)$/i.test(w) && plain(w) !== plain(track)).join(' '), name);
      });
    });
    const found = fits.map(([s]) => s), strange = typed.filter((_, i) => !fits[i].length), open = fits.findIndex((s) => s.length > 1);
    // the first joined piece is no subject: the comma too many stands in a column before it, and nobody can tell in which
    const astray = joined.has(line) && (!get('subjects').split(',')[0].trim() || !fits[0]?.length);
    const why = !fullName ? 'The name is missing.' : !email ? 'The email is missing or not right.' : seen.has(email) ? 'This email stands twice in the file.'
      : known.has(email) ? 'Is in the school already.' : !goodPassword(password) ? `The password: ${PASSWORD_RULE.toLowerCase()}` : !phoneOk(get('phone'))
        ? 'The phone number needs 10 to 15 digits.'
      : astray ? 'The line has more commas than columns. Put quotes around a cell with commas, or write ; between the words.'
      : !typed.length ? 'The subjects are missing.' : strange.length ? `Your school has no subject ${strange.join(', ')}.`
      : open >= 0 ? `Write which ${typed[open]}: ${fits[open].map((s) => s.title).join(' or ')}.` : '';
    seen.add(email);
    if (why) { result.wrong.push({ line, name: fullName || get('email'), why }); continue; }
    result.ready.push({ line, fullName, email, password, phone: phoneOf(get('phone')), department: get('department') || found[0].title,
      qualifications: get('qualifications'),
      subjects: [...new Set(found.map((s) => s._id))] });
  }
  return result;
}
