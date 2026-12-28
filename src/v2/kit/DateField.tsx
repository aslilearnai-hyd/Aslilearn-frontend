import { useState } from 'react';
import { DayPicker, type DayPickerSingleProps } from 'react-day-picker';
import { addDays, format, nextMonday, parseISO } from 'date-fns';
import { enGB } from 'date-fns/locale';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import { dayKey } from '../lib/dates';
import { Field, type FieldText } from './Field';
import { Button } from './basics';
import { Pop } from './Overlay';

/** The one month grid of the app: Monday first, same look in every calendar and date field. */
export const Month = (props: Omit<DayPickerSingleProps, 'mode'>) => (
  <DayPicker
    mode="single" required locale={enGB} weekStartsOn={1} {...props}
    components={{ IconLeft: () => <ChevronLeft />, IconRight: () => <ChevronRight />, ...props.components }}
    formatters={{ formatWeekdayName: (d) => format(d, 'EEE'), ...props.formatters }}
  />
);

/** Value is yyyy-mm-dd. Today, tomorrow and next Monday are one tap away. */
export function DateField({ label, help, error, hideLabel, value, onChange, min, max, years, optional }: FieldText & {
  value: string; onChange: (day: string) => void; min?: Date; max?: Date;
  /** Can be emptied again. */
  optional?: boolean;
  /** Show month and year lists, for far dates such as a birthday. */
  years?: { from: number; to: number };
}) {
  const [open, setOpen] = useState(false);
  const day = value ? parseISO(value) : undefined;
  const pick = (d: Date | undefined) => { if (d) { onChange(dayKey(d)); setOpen(false); } };
  const today = new Date();
  const start = min && dayKey(min) > dayKey(today) ? min : max && dayKey(max) < dayKey(today) ? max : today;
  const allowed = (d: Date) => (!min || dayKey(d) >= dayKey(min)) && (!max || dayKey(d) <= dayKey(max));
  const quick = [
    { text: 'Today', date: today },
    { text: 'Tomorrow', date: addDays(today, 1) },
    { text: 'Next Monday', date: nextMonday(today) },
  ].filter((q) => allowed(q.date));
  return (
    <Field {...{ label, help, error, hideLabel }}>{(ids) => (
      <Pop
        open={open} onOpenChange={setOpen} title={label}
        trigger={
          <button type="button" className="box select-box" {...ids} aria-labelledby={`${ids.id}-label ${ids.id}-value`}>
            <span id={`${ids.id}-value`} className={day ? '' : 'soft'}>{day ? format(day, 'EEE, d MMM yyyy') : 'Pick a day'}</span>
            <CalendarDays aria-hidden="true" />
          </button>
        }
      >
        {!years && quick.length > 0 && (
          <div className="quick">
            {quick.map((q) => <button key={q.text} type="button" onClick={() => pick(q.date)}>{q.text}</button>)}
          </div>
        )}
        <Month
          selected={day} onSelect={pick} defaultMonth={day ?? start} disabled={(d) => !allowed(d)} initialFocus={Boolean(years)}
          {...(years && { captionLayout: 'dropdown-buttons' as const, fromYear: years.from, toYear: years.to })}
        />
        {optional && value && <Button look="quiet" small className="full" onClick={() => { onChange(''); setOpen(false); }}>Clear the date</Button>}
      </Pop>
    )}</Field>
  );
}
