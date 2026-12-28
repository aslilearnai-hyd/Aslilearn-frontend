import { useMemo, useState } from 'react';
import { addDays, format, isToday, parseISO } from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Card, Chip, Head, IconButton } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectIcon, subjectLook, Thing } from '../kit/Thing';
import { useWidth } from '../kit/room';
import { dayKey } from '../lib/dates';
import { plural } from '../lib/text';
import { clock, count, isBreak, schoolWeek, weekTable, type Lesson } from './timetable';
import './week.css';

/** Whose timetable it is. */
type Side = 'class' | 'teacher';
const subject = (l: Lesson) => l.subjectId?.name ?? l.sessionType;
/** Who the lesson is with: a student sees the teacher, a teacher sees the class. */
const nameOf = (l: Lesson, side: Side) => (side === 'class' ? l.teacherId?.fullName : l.classId?.classNumber && `Class ${l.classId.classNumber}${l.classId.section ?? ''}`);
/** Room, the other side and what the school wrote. A break has none of them: what the server keeps there is only borrowed. */
const About = ({ of: l, side }: { of: Lesson; side: Side }) => (!isBreak(l) && <>
  <small>{[side === 'teacher' && nameOf(l, side), l.room, l.building, side === 'class' && nameOf(l, side)].filter(Boolean).join(', ')}</small>
  {l.notes && <small>{l.notes}</small>}
  {l.sessionType !== 'Lecture' && <Chip tone={l.sessionType === 'Exam' ? 'warn' : 'info'}>{l.sessionType}</Chip>}
</>);

type Table = ReturnType<typeof weekTable> & { side: Side };
const WeekTable = ({ days, times, side }: Table) => (
  <table className="week-table">
    <thead><tr><th scope="col">Time</th>{days.map((d) => <th key={d} scope="col" className={isToday(parseISO(d)) ? 'is-today' : ''}>{format(parseISO(d), 'EEEE')}<small>{format(parseISO(d), 'd MMM')}</small></th>)}</tr></thead>
    <tbody>{times.map((t) => (
      <tr key={t.key}>
        <th scope="row">{clock(t.from)}<small>to {clock(t.to)}</small></th>
        {t.lessons.map((list, i) => (
          <td key={days[i]}>{list.length ? <div className="lessons">{list.map((l) => (
            <div key={l._id} className={`lesson ${isBreak(l) ? '' : `hue-${subjectLook(subject(l)).hue}`}`}><b>{subject(l)}</b><About of={l} side={side} /></div>
          ))}</div> : <span className="only-readers">No lesson</span>}</td>
        ))}
      </tr>
    ))}</tbody>
  </table>
);

/** One day at a time, where the week does not fit. */
function DayList({ days, times, side }: Table) {
  const now = dayKey(new Date());
  const [chosen, setChosen] = useState(now);
  const day = days.includes(chosen) ? chosen : days[0];
  const lessons = times.flatMap((t) => t.lessons[days.indexOf(day)]);
  return (
    <>
      <div className="week-days">{days.map((d) => (
        <button key={d} type="button" aria-pressed={d === day} className={d === now ? 'is-today' : ''} onClick={() => setChosen(d)}><small aria-hidden="true">{format(parseISO(d), 'EEE')}</small><span aria-hidden="true">{format(parseISO(d), 'd')}</span><span className="only-readers">{format(parseISO(d), 'EEEE d MMMM')}</span></button>
      ))}</div>
      <div aria-live="polite">
        <p className="soft day-count">{lessons.length ? `${format(parseISO(day), 'EEEE')}, ${plural(count(lessons), 'lesson')}` : `No lessons on ${format(parseISO(day), 'EEEE')}`}</p>
        <ul>{lessons.map((l) => (
          <li key={l._id} className="row">
            <p className="lesson-time"><b>{clock(l.startTime)}</b><small>{clock(l.endTime)}</small></p>
            {isBreak(l) ? <Thing name="clock" /> : <SubjectIcon name={subject(l)} />}
            <div className="row-text lesson-about"><h3>{subject(l)}</h3><About of={l} side={side} /></div>
          </li>
        ))}</ul>
      </div>
    </>
  );
}

/** A day of the table needs 7rem, or long subject names break inside a word; the times stand in 6.25rem. */
const fits = (width: number, days: number) => width >= 6.25 + days * 7 + (days + 1) * 0.375;

/** The lessons of one week: a table, or one day at a time where that does not fit. `picture`: the timetable is also there as a picture. */
export function WeekLessons({ side, week, onWeek, lessons, failed, onRetry, picture }: { side: Side; week: Date; onWeek: (monday: Date) => void; lessons?: Lesson[]; failed: boolean; onRetry: () => void; picture: boolean }) {
  const [box, width] = useWidth<HTMLDivElement>();
  const table = useMemo(() => lessons && weekTable(lessons, week), [lessons, week]);
  const last = table ? parseISO(table.days[table.days.length - 1]) : addDays(week, 5);
  return (
    <Card>
      <Head title="Lessons" note={`${format(week, 'd MMM')} to ${format(last, 'd MMM')}`}>
        <div className="week-nav">
          <Button look="quiet" small onClick={() => onWeek(schoolWeek())}>This week</Button>
          <IconButton icon={ChevronLeft} label="Week before" onClick={() => onWeek(addDays(week, -7))} />
          <IconButton icon={ChevronRight} label="Week after" onClick={() => onWeek(addDays(week, 7))} />
        </div>
      </Head>
      <div ref={box}>
        {!table ? (failed ? <Failed what="Your lessons" onRetry={onRetry} /> : <Loading rows={5} label="Loading your lessons" />)
          : !table.times.length ? (picture ? <p className="soft">No lessons are written for this week. See the picture below.</p> : <Empty picture="clock" title="No lessons in this week" text="Holidays, or your school has not added them yet." />)
          : fits(width, table.days.length) ? <WeekTable {...table} side={side} /> : <DayList {...table} side={side} />}
      </div>
    </Card>
  );
}
