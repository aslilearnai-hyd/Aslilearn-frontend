import {
  Atom, BarChart3, BookOpen, Calculator, CalendarDays, Clock, CloudOff, FlaskConical, Gift, Globe2, House, Languages, Leaf, LibraryBig,
  Lightbulb, MessageSquareText, MonitorPlay, NotebookPen, ScrollText, Settings, ShieldCheck, Target, Trophy, Users, Volume2, type LucideIcon,
} from 'lucide-react';
import type { Tone } from '../lib/dates';

export type Hue = 'blue' | 'green' | 'orange' | 'violet' | 'teal' | 'pink';
/** Blue, violet and pink only: green, teal and orange would look like "done" and "soon". Subjects bring their own colour. */
const THINGS = {
  home: [House, 'blue'], learn: [BookOpen, 'violet'], practice: [Target, 'pink'], people: [Users, 'blue'], settings: [Settings, 'violet'],
  books: [LibraryBig, 'violet'], bulb: [Lightbulb, 'pink'], calendar: [CalendarDays, 'violet'], certificate: [ShieldCheck, 'pink'], chart: [BarChart3, 'violet'],
  chat: [MessageSquareText, 'blue'], clock: [Clock, 'blue'], cloud: [CloudOff, 'blue'], gift: [Gift, 'violet'], notebook: [NotebookPen, 'blue'], paper: [ScrollText, 'violet'], trophy: [Trophy, 'pink'],
  atom: [Atom, 'blue'], flask: [FlaskConical, 'violet'], globe: [Globe2, 'violet'], language: [Languages, 'pink'], leaf: [Leaf, 'blue'], numbers: [Calculator, 'blue'], screen: [MonitorPlay, 'violet'], sound: [Volume2, 'pink'],
} satisfies Record<string, [LucideIcon, Hue]>;
export type ThingName = keyof typeof THINGS;

/**
 * A line icon on a two-tone tile. The same thing has the same icon and colour everywhere.
 * `hue` for a subject, which has its own colour. `tone` only for something urgent or done; then the tile shows that. Decoration: the text beside it says the same.
 */
export function Thing({ name, tone = 'info', hue, big }: { name: ThingName; tone?: Tone; hue?: Hue; big?: boolean }) {
  const [Icon, own] = THINGS[name];
  return <span className={`thing ${tone === 'info' ? `hue-${hue ?? own}` : `tone-${tone}`} ${big ? 'thing-big' : ''}`} aria-hidden="true"><Icon /></span>;
}

export type Subject = { picture: ThingName; drawing: DrawingName; hue: Hue };
export type DrawingName = 'atom' | 'wave' | 'graph' | 'molecule' | 'leaf' | 'globe' | 'book' | 'words' | 'code';
const SUBJECTS: [RegExp, Subject][] = [
  [/math|algebra|geometry/i, { picture: 'numbers', drawing: 'graph', hue: 'blue' }],
  [/physic/i, { picture: 'atom', drawing: 'wave', hue: 'violet' }],
  [/chem/i, { picture: 'flask', drawing: 'molecule', hue: 'pink' }],
  [/bio|botany|zoo|environment|evs/i, { picture: 'leaf', drawing: 'leaf', hue: 'green' }],
  [/social|history|geo|civic|econom/i, { picture: 'globe', drawing: 'globe', hue: 'teal' }],
  [/computer|coding|\bcs\b|\bit\b/i, { picture: 'screen', drawing: 'code', hue: 'violet' }],
  [/science/i, { picture: 'atom', drawing: 'atom', hue: 'green' }],
  [/english/i, { picture: 'learn', drawing: 'book', hue: 'pink' }],
  [/hindi|sanskrit|telugu|tamil|kannada|marathi|language/i, { picture: 'language', drawing: 'words', hue: 'orange' }],
];
/** The same subject has the same drawing and colour everywhere. */
export const subjectLook = (name: string): Subject => SUBJECTS.find(([is]) => is.test(name))?.[1] ?? { picture: 'books', drawing: 'book', hue: 'teal' };
export const SubjectIcon = ({ name }: { name: string }) => { const { picture, hue } = subjectLook(name); return <Thing name={picture} hue={hue} />; };
