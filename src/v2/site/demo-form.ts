import { INDIAN_STATES } from '../../components/marketing/seo.ts';
import { emailError } from '../auth/rules.ts';

export type Role = 'school_admin' | 'teacher' | 'student_parent';
/** `kind`: a line of text when it is not there. `many`: several can be chosen. `name` is what the server and the leads list know it by. */
export type Ask = {
  name: string; label: string; kind?: 'email' | 'tel' | 'pin' | 'area' | 'one' | 'many'; options?: { value: string; label: string }[];
  open?: true; hint?: string;
};
export type Answers = Record<string, string | string[]>;

const same = (of: readonly string[]) => of.map((value) => ({ value, label: value }));
const NUMBERS = ['6', '7', '8', '9', '10'], CLASSES = same(NUMBERS.map((n) => `Class ${n}`)), BOARDS = same(['CBSE', 'CISCE/ICSE', 'State Board/SSC', 'Other']);
const STATE: Ask = { name: 'state', label: 'State', kind: 'one', options: same(INDIAN_STATES), hint: 'Select state' };
const CITY: Ask = { name: 'city', label: 'City' };
const MESSAGE: Ask = { name: 'message', label: 'Message (optional)', kind: 'area', open: true };

export const ASKS: Record<Role, Ask[]> = {
  school_admin: [
    { name: 'schoolName', label: 'School name' }, { name: 'contactName', label: 'Contact person’s name' },
    { name: 'designation', label: 'Designation', kind: 'one', hint: 'Select',
      options: same(['Principal', 'Director', 'Coordinator', 'Administrator', 'Other']) },
    { name: 'email', label: 'Official email', kind: 'email' }, { name: 'phone', label: 'Mobile / WhatsApp', kind: 'tel' }, CITY,
    { name: 'address', label: 'Complete school address', kind: 'area' }, { name: 'pin', label: 'PIN code', kind: 'pin' }, STATE,
    { name: 'classesRequired', label: 'Classes required', kind: 'many', options: CLASSES },
    { name: 'academicBoards', label: 'Academic board', kind: 'many', options: BOARDS },
    { name: 'programmeInterest', label: 'Programme interest', kind: 'many',
      options: same(['Board Learning', 'IIT Foundation', 'Board + IIT Foundation', 'Teacher Plan', 'Institutional Plan']) },
    MESSAGE,
  ],
  teacher: [
    { name: 'teacherName', label: 'Teacher’s name' }, { name: 'schoolName', label: 'School name' },
    { name: 'email', label: 'Email', kind: 'email' }, { name: 'phone', label: 'Mobile / WhatsApp', kind: 'tel' },
    { name: 'address', label: 'School address', kind: 'area' }, CITY, STATE,
    { name: 'subjectsTaught', label: 'Subjects taught', kind: 'many', options: same(['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Reasoning']) },
    { name: 'classesTaught', label: 'Classes taught', kind: 'many', options: CLASSES },
    { name: 'academicBoards', label: 'Academic board', kind: 'many', options: BOARDS },
    { name: 'planInterest', label: 'Plan interest', kind: 'one', hint: 'Select plan',
      options: same(['Board Support', 'IIT Foundation', 'Board + IIT Foundation', 'Teacher Annual Plan']) },
    MESSAGE,
  ],
  student_parent: [
    { name: 'studentName', label: 'Student’s name' }, { name: 'parentName', label: 'Parent / guardian’s name' },
    { name: 'schoolName', label: 'School name' }, { name: 'email', label: 'Parent email', kind: 'email' },
    { name: 'phone', label: 'Parent mobile / WhatsApp', kind: 'tel' }, CITY, { name: 'address', label: 'Residential address', kind: 'area' }, STATE,
    { name: 'classNumber', label: 'Class', kind: 'one', options: NUMBERS.map((n) => ({ value: n, label: `Class ${n}` })), hint: 'Select class' },
    { name: 'academicBoard', label: 'Academic board', kind: 'one', options: BOARDS, hint: 'Select board' },
    { name: 'learningPlan', label: 'Learning plan', kind: 'one', options: same(['Board Learning ₹99/month', 'Board + IIT Foundation ₹249/month']),
      hint: 'Select plan' },
    MESSAGE,
  ],
};

export function mistakes(role: Role, answers: Answers): Record<string, string> {
  const wrong: Record<string, string> = {};
  for (const { name, label, kind, open } of ASKS[role]) {
    const given = answers[name] ?? '', text = typeof given === 'string' ? given.trim() : '';
    if (open) continue;
    if (kind === 'many') { if (!given.length) wrong[name] = 'Choose at least one.'; continue; }
    if (!text) wrong[name] = `${label} is needed.`;
    else if (kind === 'email') { const no = emailError(text); if (no) wrong[name] = no; }
    else if (kind === 'pin' && !/^\d{6}$/.test(text)) wrong[name] = 'PIN code must be 6 digits.';
    else if (kind === 'tel' && text.length < 8) wrong[name] = 'Write the whole phone number.'; // the server asks for 8 signs
    else if (/Name$/.test(name) && text.length < 2) wrong[name] = 'Write the whole name.'; // and for 2
  }
  return wrong;
}

const LISTS = [
  'classesRequired', 'academicBoards', 'programmeInterest', 'subjectsTaught', 'classesTaught', 'boardSupport', 'iitSupport', 'subjectsNeedingSupport',
];
/** The same names as on the old page: the leads are read by them. Every list is there, also an empty one. */
export const body = (role: Role, answers: Answers, search: string) => ({
  role, ...answers, ...Object.fromEntries(LISTS.map((name) => [name, answers[name] ?? []])), sourcePage: '/book-a-demo', campaign: search,
});
