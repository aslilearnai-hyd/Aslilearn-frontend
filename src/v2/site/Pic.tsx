import {
  BarChart3, BookOpen, Calculator, CalendarDays, CircleCheck, ClipboardList, FileText, Flame, FlaskConical, Heart, House, IdCard, Inbox, Lightbulb,
  MessageSquareText, MountainSnow, Presentation, School, Shield, Sparkles, SquarePlay, StickyNote, Target, ToggleRight, Trophy, Users, Wallet, Zap,
  type LucideIcon,
} from 'lucide-react';
import type { Hue } from '../kit/Thing';

/** The pictures of the website design. The portals have their own, fewer set in kit/Thing. */
const PICTURES = {
  people: [Users, 'blue'], board: [Presentation, 'teal'], school: [School, 'blue'], trophy: [Trophy, 'green'], idcard: [IdCard, 'blue'],
  switch: [ToggleRight, 'blue'], book: [BookOpen, 'teal'], chart: [BarChart3, 'blue'], chat: [MessageSquareText, 'blue'], bolt: [Zap, 'green'],
  exam: [FileText, 'orange'], note: [StickyNote, 'green'], summit: [MountainSnow, 'blue'], target: [Target, 'orange'], clip: [ClipboardList, 'green'],
  film: [SquarePlay, 'orange'], fire: [Flame, 'green'], wallet: [Wallet, 'teal'], okay: [CircleCheck, 'blue'], bulb: [Lightbulb, 'green'],
  shield: [Shield, 'blue'], heart: [Heart, 'orange'], home: [House, 'blue'], flask: [FlaskConical, 'blue'], sum: [Calculator, 'blue'],
  spark: [Sparkles, 'orange'], tray: [Inbox, 'teal'], calendar: [CalendarDays, 'orange'],
} satisfies Record<string, [LucideIcon, Hue]>;
export type PicName = keyof typeof PICTURES;

/** Decoration: the text beside it says the same. */
export function Pic({ name, big }: { name: PicName; big?: boolean }) {
  const [Icon, hue] = PICTURES[name];
  return <span className={`thing hue-${hue} ${big ? 'thing-big' : ''}`} aria-hidden="true"><Icon /></span>;
}
