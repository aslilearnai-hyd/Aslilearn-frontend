// Made-up data for the comparison page only.
import { addDays } from 'date-fns';
import { dayKey } from '../lib/dates';
import type { CalendarEvent } from '../kit/EventCalendar';
import type { Reminder } from '../kit/Reminders';
import type { Option } from '../kit/Select';
import type { Stat } from '../kit/basics';

const day = (n: number) => dayKey(addDays(new Date(), n));

export const chapters: Option[] = [
  ['Science', 'Crop production and management'], ['Science', 'Force and pressure'], ['Science', 'Friction'], ['Science', 'Sound'],
  ['Science', 'Light'], ['Mathematics', 'Rational numbers'], ['Mathematics', 'Linear equations in one variable'],
  ['Mathematics', 'Understanding quadrilaterals'], ['Mathematics', 'Squares and square roots'], ['English', 'The best Christmas present in the world'],
].map(([group, label], i) => ({ value: `c${i}`, label, group, note: `Chapter ${(i % 5) + 1}` }));
export const classes: Option[] = [{ value: '8A', label: 'Class 8A', note: '12 students' }, { value: '8B', label: 'Class 8B', note: '10 students' }, { value: '9A', label: 'Class 9A', note: '34 students' }];

export const events: CalendarEvent[] = [
  { id: 'e1', title: 'Friction quick quiz', day: day(0), tone: 'info', kind: 'Quiz', note: '4 questions' },
  { id: 'e2', title: 'Force and pressure worksheet', day: day(0), tone: 'warn', kind: 'Homework due', note: 'Ms Rao' },
  { id: 'e3', title: 'Unit test: Friction', day: day(1), tone: 'bad', kind: 'Exam', note: '20 minutes' },
  { id: 'e4', title: 'Science fair', day: day(4), lastDay: day(5), tone: 'ok', kind: 'School event', note: 'Main hall' },
  { id: 'e5', title: 'Parent–teacher meeting', day: day(-3), tone: 'ok', kind: 'School event', note: '10:00' },
  { id: 'e6', title: 'Rational numbers practice', day: day(6), tone: 'info', kind: 'Quiz', note: '10 questions' },
];

const none = () => undefined;
export const reminders: Reminder[] = [
  { id: 'r1', title: 'Force and pressure worksheet', note: 'Homework, set by Ms Rao', when: 'Overdue', group: 'Do now', tone: 'bad', picture: 'notebook', unread: true, onOpen: none },
  { id: 'r2', title: 'Unit test: Friction', note: '7 questions, 20 minutes', when: 'Tomorrow', group: 'Do now', tone: 'warn', picture: 'paper', unread: true, onOpen: none },
  { id: 'r3', title: 'Ms Rao wrote a remark', note: '“Good reasons in questions 1 and 2”', when: '2 h ago', group: 'New for you', tone: 'ok', picture: 'chat', unread: true, onOpen: none },
  { id: 'r4', title: 'New chapter: Sound', note: 'Science, 5 sections', when: 'Mon', group: 'New for you', tone: 'info', picture: 'books', onOpen: none },
];

export const stats: Stat[] = [
  { value: '45m', title: 'Study time', note: 'This week', picture: 'clock' },
  { value: '54%', title: 'Overall progress', note: 'Across all subjects', picture: 'chart' },
  { value: '60%', title: 'Work finished', note: '2 tasks open', picture: 'certificate' },
  { value: '4', title: 'Day streak', note: 'Best so far: 9', picture: 'trophy' },
];

export type Student = { id: string; name: string; email: string; className: string; done: number; score: number | null; seen: string };
const names = ['Aarav Sharma', 'Meera Nair', 'Rohan Gupta', 'Ananya Reddy', 'Kabir Singh', 'Diya Patel', 'Arjun Rao', 'Isha Verma', 'Venkata Satyanarayana Subrahmanyam', 'Zoya Khan', 'Neel Joshi', 'Pooja Iyer'];
export const students: Student[] = Array.from({ length: 46 }, (_, i) => ({
  id: `s${i}`, name: names[i % 12] + (i > 11 ? ` ${Math.floor(i / 12) + 1}` : ''),
  email: `${names[i % 12].split(' ')[0].toLowerCase()}${i}@greenvalley.example`, className: i % 2 ? '8B' : '8A',
  done: (i * 37) % 101, score: i % 9 === 4 ? null : 35 + ((i * 23) % 61), seen: i % 5 === 3 ? '9 days ago' : i % 3 ? 'Yesterday' : 'Today',
}));
