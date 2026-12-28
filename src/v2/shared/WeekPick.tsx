import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays, format, parseISO } from 'date-fns';
import { useLocation, useSearch } from 'wouter';
import { IconButton } from '../kit/basics';
import { DateField } from '../kit/DateField';
import { dayKey, dayWords } from '../lib/dates';
import { moveWeek, weekOf } from './week';

export const weekWords = (week: string) => `${format(parseISO(week), 'd MMM')} to ${dayWords(addDays(parseISO(week), 6))}`;
/** The week stands in the address, so the list and a school show the same one. */
export const useWeek = () => weekOf(new URLSearchParams(useSearch()));

/** Week by week, or straight to the week of a day. */
export function WeekPick() {
  const week = useWeek(), [here, go] = useLocation(), show = (day: string) => go(`${here}?week=${day}`, { replace: true }), move = (by: number) => show(moveWeek(week, by));
  return <div className="two"><IconButton icon={ChevronLeft} label="The week before" onClick={() => move(-1)} /><b aria-live="polite">{weekWords(week)}</b><IconButton icon={ChevronRight} label="The week after" disabled={moveWeek(week, 1) > dayKey(new Date())} onClick={() => move(1)} /><DateField hideLabel label="Week with this day" value={week} max={new Date()} onChange={show} /></div>;
}
