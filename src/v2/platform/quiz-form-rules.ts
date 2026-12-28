import type { Question } from '../shared/question.ts';
import { classWords, plural } from '../lib/text.ts';

export type Audience = 'all_schools' | 'schools' | 'trial' | 'all_members' | 'specific_members';
export type OfficeQuiz = { _id: string; title: string; description: string; type: string; difficulty: string; points: number; duration: number; subject?: { _id: string; name: string } | null; board?: string; classNumber?: string; questions: number; isActive: boolean; promptOnLogin: boolean; scheduleType: 'once' | 'daily' | 'weekly'; scheduleDays: number[]; audienceType: Audience; targetSchools: string[]; targetUserIds: string[]; createdAt: string; trialOnly?: boolean };
export type BankQuestion = { _id: string; sourceId: string; questionText: string; options: { text: string; isCorrect: boolean }[]; correctAnswer: unknown; explanation: string; difficulty: string; classNumber: string; category: string };
export const KINDS = [{ value: 'quiz', label: 'Quiz' }, { value: 'iq-test', label: 'IQ test' }, { value: 'rank-boost', label: 'Rank boost' }, { value: 'challenge', label: 'Challenge' }];
export const LEVELS = [{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Middle' }, { value: 'hard', label: 'Hard' }, { value: 'expert', label: 'Very hard' }];
export const AUDIENCES: { value: Audience; title: string; note: string }[] = [
  { value: 'all_schools', title: 'All schools', note: 'Students of every school' }, { value: 'schools', title: 'Chosen schools', note: 'Only the schools you tick' }, { value: 'trial', title: 'Trial members', note: 'People who try the app' },
  { value: 'all_members', title: 'Everyone', note: 'Schools and members' }, { value: 'specific_members', title: 'Chosen members', note: 'Only the people you tick' },
];
/** Older and AI made quizzes are kept as "trial only" beside "all schools"; the server then shows them to trial members. */
const audienceOf = (q: OfficeQuiz): Audience => (q.trialOnly ? 'trial' : q.audienceType);
/** Sunday is 0 for the server. */
export const DAYS = [['1', 'Mon'], ['2', 'Tue'], ['3', 'Wed'], ['4', 'Thu'], ['5', 'Fri'], ['6', 'Sat'], ['0', 'Sun']].map(([value, title]) => ({ value, title }));
export const kindName = (q: OfficeQuiz) => (q.scheduleType === 'daily' ? 'Every day' : q.scheduleType === 'weekly' ? `Every week${q.scheduleDays.length ? `: ${DAYS.filter((d) => q.scheduleDays.includes(+d.value)).map((d) => d.title).join(', ')}` : ''}` : KINDS.find((k) => k.value === q.type)?.label ?? 'Quiz');
export const forWhom = (q: OfficeQuiz) => (audienceOf(q) === 'schools' ? plural(q.targetSchools.length, 'school') : audienceOf(q) === 'specific_members' ? plural(q.targetUserIds.length, 'member') : AUDIENCES.find((a) => a.value === audienceOf(q))?.title ?? '');
export const quizClass = (c?: string) => (!c || /^(all|\*)$/i.test(c) ? 'All classes' : classWords(c));

export type QuizForm = { title: string; description: string; type: string; difficulty: string; points: string; duration: string; subject: string; cls: string; schedule: OfficeQuiz['scheduleType']; days: string[]; audience: Audience; schools: string[]; members: string[]; prompt: boolean; active: boolean };
export const quizForm = (q?: OfficeQuiz): QuizForm => ({
  title: q?.title ?? '', description: q?.description ?? '', type: KINDS.some((k) => k.value === q?.type) ? q!.type : 'quiz', difficulty: q?.difficulty ?? 'medium', points: String(q?.points ?? 100), duration: String(q?.duration ?? 30), subject: q?.subject?._id ?? '', cls: !q ? '8' : /^\d+$/.test(q.classNumber ?? '') ? q.classNumber! : 'all',
  schedule: q?.scheduleType ?? 'once', days: (q?.scheduleDays ?? []).map(String), audience: q ? audienceOf(q) : 'all_schools', schools: (q?.targetSchools ?? []).map(String), members: (q?.targetUserIds ?? []).map(String), prompt: q?.promptOnLogin ?? false, active: q?.isActive ?? true,
});
export function quizMistakes(f: QuizForm): Partial<Record<keyof QuizForm, string>> {
  const all: Partial<Record<keyof QuizForm, string>> = {
    title: f.title.trim() ? '' : 'Write the name.', subject: f.subject ? '' : 'Choose the subject.', duration: +f.duration >= 1 ? '' : 'At least 1 minute.', points: f.points !== '' ? '' : 'Write a number, 0 is fine.', days: f.schedule === 'weekly' && !f.days.length ? 'Choose at least one day.' : '',
    schools: f.audience === 'schools' && !f.schools.length ? 'Choose at least one school.' : '', members: f.audience === 'specific_members' && !f.members.length ? 'Choose at least one member.' : '',
  };
  return Object.fromEntries(Object.entries(all).filter(([, t]) => t));
}
/** All of it goes every time: the server sets the audience from what it gets. The questions are kept on another way. */
export const quizBody = (f: QuizForm, board?: string) => ({
  title: f.title.trim(), description: f.description.trim(), type: f.schedule === 'once' ? f.type : f.schedule, difficulty: f.difficulty, points: +f.points, duration: +f.duration, subject: f.subject, ...(board && { board }), classNumber: f.cls, isActive: f.active, scheduleType: f.schedule, scheduleDays: f.schedule === 'weekly' ? f.days.map(Number) : [],
  audienceType: f.audience, targetSchools: f.audience === 'schools' ? f.schools : [], targetUserIds: f.audience === 'specific_members' ? f.members : [], trialOnly: f.audience === 'trial', promptOnLogin: f.audience === 'trial' && f.prompt,
});
export const bankAsked = (q: BankQuestion): Question => ({ _id: q._id, questionText: q.questionText, questionType: 'mcq', options: q.options, correctAnswer: q.correctAnswer, marks: 1 });
export const BANK_EXAMPLE = [
  ['Q_ID', 'Class', 'Question', 'Option_A', 'Option_B', 'Option_C', 'Option_D', 'Correct_Answer', 'Difficulty', 'Category', 'Subcategory', 'Tags', 'Explanation', 'Active'],
  ['C8-0001', 8, 'Which number comes next: 2, 4, 8, 16?', 18, 24, 32, 20, 'C', 'Easy', 'Reasoning', 'Number series', 'series', 'Each number is twice the one before.', 'Yes'],
];
