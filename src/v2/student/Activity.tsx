import { useMemo, type CSSProperties } from 'react';
import { format } from 'date-fns';
import { updateStudyTime } from '@/utils/studyTimeTracker';
import { Card, Head, Stats } from '../kit/basics';
import { Failed, Loading } from '../kit/States';
import { plural, studyTime } from '../lib/text';
import { useRanks, useResults, useWeek } from './data';
import { answered, week } from './progress-rules';
import './progress.css';

const middle = (n: number[]) => Math.round(n.reduce((a, b) => a + b, 0) / n.length);
/** How much a student did: four numbers and the minutes of this week. On Streaks and on Profile. */
export function Activity() {
  const active = useWeek(), results = useResults().data, ranks = useRanks().data, done = answered(results ?? []);
  const days = useMemo(() => week(active.data?.days ?? [], updateStudyTime().today), [active.data]), total = days.reduce((n, d) => n + (d.minutes ?? 0), 0);
  return (
    <>
      <Stats items={[
        { value: active.data ? plural(active.data.streak, 'day') : '–', title: 'In a row', note: 'Days you came to learn', picture: 'calendar' },
        { value: results ? String(done.all) : '–', title: 'Questions', note: 'Answered in exams', picture: 'paper' },
        { value: done.percent === null ? '–' : `${done.percent}%`, title: 'Right answers', note: 'Of those you answered', picture: 'chart' },
        { value: ranks?.length ? String(middle(ranks.map((r) => r.rank))) : '–', title: 'Your rank', note: 'On average, in exams', picture: 'trophy' },
      ]} />
      <Card>
        <Head title="Study time this week" note={active.data && `${studyTime(total)} in all`} />
        {!active.data ? (active.isError ? <Failed what="Your study time" onRetry={() => void active.refetch()} /> : <Loading label="Loading your study time" />) : (
          <ol className="week">{days.map((d) => (
            <li key={d.date} className={d.minutes ? '' : 'no-time'} aria-current={d.isToday ? 'date' : undefined}>
              <i aria-hidden="true" style={{ '--share': `${d.share}%` } as CSSProperties} /><b>{d.minutes === null ? '–' : studyTime(d.minutes)}</b><small>{d.isToday ? 'Today' : <><span aria-hidden="true">{d.day}</span><span className="only-readers">{format(new Date(d.date), 'EEEE')}</span></>}</small>
            </li>
          ))}</ol>
        )}
      </Card>
    </>
  );
}
