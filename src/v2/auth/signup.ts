import { CURRICULUM_BOARD_OPTIONS, INDIVIDUAL_CLASS_OPTIONS } from '../../lib/individual-signup.ts';
import { IIT_TRACK_SPECS } from '../../lib/iit-track-specs.ts';
import { boardSubjects } from '../shared/board-subjects.ts';
import { emailError, passwordError } from './rules.ts';

export type SignUp = {
  role: 'student' | 'teacher'; fullName: string; email: string; phone: string; schoolName: string; password: string;
  classNumber: string; curriculumBoard: string; interestedCourses: string[]; interestedSubjects: string[]; iitCategories: string[];
};
const NEW: SignUp = { role: 'student', fullName: '', email: '', phone: '', schoolName: '', password: '', classNumber: '', curriculumBoard: CURRICULUM_BOARD_OPTIONS[0], interestedCourses: [], interestedSubjects: [], iitCategories: [] };

/** The server's list also holds CBSE and STATE. Those are boards, and the board has its own question. */
export const GOALS = ['Board Exams', 'IIT Foundation', 'NEET'];
/** Where the subjects come from. No class chosen (a teacher may leave it open): those of all classes. */
export const subjectsFor = (f: Pick<SignUp, 'curriculumBoard' | 'classNumber'>) => boardSubjects(f.curriculumBoard, (f.classNumber ? [f.classNumber] : INDIVIDUAL_CLASS_OPTIONS).map((c) => c.replace(/\D/g, '')));
/** The answer with only the subjects that are on offer. As long as the list is not there, nothing is taken away. */
export const withOffered = (f: SignUp, offered: string[]): SignUp => (offered.length ? { ...f, interestedSubjects: f.interestedSubjects.filter((s) => offered.includes(s)) } : f);

const COURSES: Record<string, string[]> = { board: ['Board Exams'], iit: ['IIT Foundation'], both: ['Board Exams', 'IIT Foundation'] };
/** The price list sends people here with ?class=Class 8&track=BETA&package=both. */
export function fromAddress(search: string): SignUp {
  const q = new URLSearchParams(search), track = (q.get('track') ?? '').toUpperCase(), number = q.get('class')?.match(/\d+/)?.[0];
  return {
    ...NEW,
    classNumber: INDIVIDUAL_CLASS_OPTIONS.find((c) => c === `Class ${number}`) ?? '',
    iitCategories: IIT_TRACK_SPECS.some((t) => t.code === track) ? [track] : [],
    interestedCourses: COURSES[(q.get('package') ?? '').toLowerCase()] ?? [],
  };
}

/** Ten digits. +91 or 0 in front is how people write it, not a part of the number. */
export const phoneDigits = (typed: string) => { const d = typed.replace(/\D/g, ''); return d.length > 10 ? d.replace(/^(?:0091|91|0)(?=\d{10}$)/, '') : d; };

/** What is wrong, in the order of the page. The server asks for the same things. */
export function mistakes(f: SignUp): Partial<Record<keyof SignUp, string>> {
  const all: Partial<Record<keyof SignUp, string>> = {
    fullName: f.fullName.trim() ? '' : 'Write your name.',
    email: emailError(f.email.trim().toLowerCase()),
    phone: phoneDigits(f.phone).length === 10 ? '' : 'Write a phone number with 10 digits.',
    password: passwordError(f.password),
    schoolName: f.schoolName.trim() ? '' : 'Write the name of your school.',
    classNumber: f.classNumber || f.role === 'teacher' ? '' : 'Choose your class.',
    interestedCourses: f.interestedCourses.length ? '' : 'Choose at least one.',
    interestedSubjects: f.interestedSubjects.length ? '' : 'Choose at least one.',
  };
  return Object.fromEntries(Object.entries(all).filter(([, text]) => text));
}

/** The password too: the server cuts blanks off at sign-in, but not here. With one left in, nobody could ever sign in. */
export const signUpBody = (f: SignUp) => ({ ...f, fullName: f.fullName.trim(), email: f.email.trim(), schoolName: f.schoolName.trim(), password: f.password.trim(), phone: phoneDigits(f.phone), accountSource: 'web_register' });
