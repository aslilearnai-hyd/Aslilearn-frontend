import { useId, useMemo, useState, type ReactNode } from 'react';
import { addDays, addMonths, eachDayOfInterval, format, isSameDay, isSameMonth, isToday, parseISO, startOfMonth, startOfWeek } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { CaptionProps } from 'react-day-picker';
import { Link } from 'wouter';
import { useIsMobile } from '@/hooks/use-mobile';
import { dayKey, type Tone } from '../lib/dates';
import { plural } from '../lib/text';
import { Button, IconButton } from './basics';
import { Month } from './DateField';
import { useWidth } from './room';

/** `path`: where a tap leads. Without it the event is only text. `end`: a button of its own. */
export type CalendarEvent = { id: string; title: string; day: string; lastDay?: string; tone: Tone; kind: string; note?: string; path?: string; end?: ReactNode };

const EventList = ({ events, note }: { events: CalendarEvent[]; note: (e: CalendarEvent) => (string | undefined)[] }) => (
  <ul>
    {events.map((e) => {
      const inside: ReactNode = <><i className={`tone-${e.tone}`} aria-hidden="true" /><span><b>{e.title}</b><small>{note(e).filter(Boolean).join(', ')}</small></span></>;
      return <li key={e.id}>{e.path ? <Link href={e.path}>{inside}<ChevronRight aria-hidden="true" /></Link> : <p>{inside}{e.end}</p>}</li>;
    })}
  </ul>
);

/** The calendar has one head for week and month; the month grid only needs its name for screen readers. */
const Caption = ({ id, displayMonth }: CaptionProps) => <span id={id} className="only-readers">{format(displayMonth, 'MMMM yyyy')}</span>;

/** In rem: a day that can show names, the list beside the month, and the space between them (kit.css). */
const DAY = 5.75, LIST = 14, GAPS = 3, BETWEEN = 1.75;

/**
 * One calendar for all portals. Tap a day, its events show in the list. The chosen day decides what month is on the screen.
 * `big` writes the event names inside the days where they have room; the small one shows dots.
 * On a phone it opens as one week, with a button for the month.
 */
export function EventCalendar({ events, start, big, loading, onMonth, onDay }: { events: CalendarEvent[]; /** The day it opens with. */ start?: Date; big?: boolean; /** Events of this month are on the way. */ loading?: boolean; /** Another month is on the screen: load its events. */ onMonth?: (day: Date) => void; onDay?: (day: Date) => void }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const names = big && width >= 7 * DAY + GAPS, beside = big && width >= 7 * DAY + GAPS + BETWEEN + LIST;
  const [day, showDay] = useState(() => start ?? new Date());
  const setDay = (d: Date) => { showDay(d); onDay?.(d); if (!isSameMonth(d, day)) onMonth?.(d); };
  const [showMonth, setShowMonth] = useState(false);
  const phone = useIsMobile(), week = phone && !showMonth;
  const step = (n: 1 | -1) => {
    if (week) return setDay(addDays(day, n * 7));
    const month = startOfMonth(addMonths(startOfMonth(day), n)), now = new Date();
    setDay(isSameMonth(month, now) ? now : month);
  };
  const title = useId();
  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of events)
      for (const d of eachDayOfInterval({ start: parseISO(dayKey(e.day)), end: parseISO(dayKey(e.lastDay ?? e.day)) }))
        map.set(dayKey(d), [...(map.get(dayKey(d)) ?? []), e]);
    return map;
  }, [events]);
  const on = (d: Date) => byDay.get(dayKey(d)) ?? [];

  const dayContent = (date: Date) => {
    const list = on(date);
    return (
      <>
        <span aria-hidden="true" className="day-number">{format(date, 'd')}</span>
        <span className="only-readers">{format(date, 'EEEE d MMMM')}{isToday(date) && ', today'}{list.length > 0 && `, ${plural(list.length, 'event')}`}</span>
        {list.length > 0 && (
          <span aria-hidden="true" className={names && !week ? 'day-names' : 'day-dots'}>
            {names && !week
              ? <>{list.slice(0, 2).map((e) => <i key={e.id} className={`tone-${e.tone}`}>{e.title}</i>)}{list.length > 2 && <em>{list.length - 2} more</em>}</>
              : list.slice(0, 3).map((e) => <i key={e.id} className={`tone-${e.tone}`} />)}
          </span>
        )}
      </>
    );
  };

  const monday = startOfWeek(day, { weekStartsOn: 1 });
  const chosen = on(day);
  const next = useMemo(() => events.filter((e) => dayKey(e.day) > dayKey(day)).sort((a, b) => dayKey(a.day).localeCompare(dayKey(b.day))).slice(0, 4), [events, day]);
  return (
    <div ref={box} className={`calendar ${names ? 'calendar-names' : ''} ${beside ? 'calendar-beside' : ''}`}>
      <div>
        <div className="calendar-head">
          <strong id={title} aria-live="polite">{format(day, width < 20 ? 'MMM yyyy' : 'MMMM yyyy')}</strong>
          <Button look="quiet" small onClick={() => setDay(new Date())}>Today</Button>
          <IconButton icon={ChevronLeft} label={week ? 'Week before' : 'Month before'} onClick={() => step(-1)} />
          <IconButton icon={ChevronRight} label={week ? 'Week after' : 'Month after'} onClick={() => step(1)} />
        </div>
        {week ? (
          <div className="week-days" role="group" aria-labelledby={title}>
            {Array.from({ length: 7 }, (_, i) => addDays(monday, i)).map((d) => (
              <button key={dayKey(d)} type="button" aria-pressed={isSameDay(d, day)} className={isToday(d) ? 'is-today' : ''} onClick={() => setDay(d)}>
                <small aria-hidden="true">{format(d, 'EEE')}</small>{dayContent(d)}
              </button>
            ))}
          </div>
        ) : <Month selected={day} onSelect={(d) => d && setDay(d)} month={day} onMonthChange={setDay} showOutsideDays={big} components={{ Caption }} formatters={{ formatDay: dayContent }} />}
        {phone && <Button look="quiet" small className="full" onClick={() => setShowMonth(!showMonth)}>{showMonth ? 'Show one week' : 'Show the month'}</Button>}
      </div>
      <div className="day-list" aria-live="polite">
        <h3>{isToday(day) ? 'Today' : format(day, 'EEEE, d MMMM')}</h3>
        {chosen.length === 0 ? <p className="soft">{loading ? 'Loading' : 'Nothing planned.'}</p> : <EventList events={chosen} note={(e) => [e.kind, e.note]} />}
        {next.length > 0 && <><h3>Coming up</h3><EventList events={next} note={(e) => [format(parseISO(dayKey(e.day)), 'EEE, d MMM'), e.kind]} /></>}
      </div>
    </div>
  );
}
