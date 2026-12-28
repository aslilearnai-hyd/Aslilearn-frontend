import { format, parseISO } from 'date-fns';
import { Link } from 'wouter';
import { consecutiveDailyStreak } from '@/lib/quiz-play-stats';
import { buttonClass, Card } from '../kit/basics';
import { Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import type { useNextTasks } from './data';
import { toneOf } from './paper';
import { quizWeek } from './rules';
import './streak.css';

export const reviewPath = (day: string) => `/iq-rank-boost-subjects?review=${day}`;

/** Days in a row with a finished daily quiz, the last week, and the way to today's quiz or its answers. */
export function QuizStreak({ next }: { next: Pick<ReturnType<typeof useNextTasks>, 'daily' | 'quizzes' | 'loading' | 'failed' | 'retry'> }) {
  const { daily: status, quizzes } = next;
  if (next.loading) return <Card><Loading rows={1} label="Loading the daily quiz" /></Card>;
  if (next.failed) return <Card><Failed what="The daily quiz" onRetry={next.retry} /></Card>;
  const daily = quizzes.find((q) => q.daily), streak = consecutiveDailyStreak(status);
  const done = Boolean(status?.today?.completed || status?.lockedUntilTomorrow);
  return (
    <Card className="streak">
      <Thing name="bulb" />
      <div><h2>{streak ? `${streak}‑day quiz streak` : 'Start your quiz streak today'}</h2><p className="soft">{done ? 'Today is done. The next quiz opens at midnight.' : daily ? 'Finish today’s quiz to add a day.' : 'The next daily quiz shows here.'}</p></div>
      <ol className="streak-days">
        {quizWeek(status).map(({ day, done: played, score }, i) => {
          const inside = <><b>{played ? (score === null ? 'Done' : `${score}%`) : <><span aria-hidden="true">–</span><span className="only-readers">no quiz</span></>}</b><small>{i === 6 ? 'Today' : format(parseISO(day), 'EEE')}</small></>;
          return <li key={day} className={played ? `played tone-${score === null ? 'info' : toneOf(score)}` : ''}>{played ? <Link href={reviewPath(day)}>{inside}</Link> : <span>{inside}</span>}</li>;
        })}
      </ol>
      {done && status?.today ? <Link href={reviewPath(status.today.dateKey)} className={buttonClass('plain')}>See today’s answers</Link>
        : daily && <Link href={daily.path} className={buttonClass()}>Start today’s quiz</Link>}
    </Card>
  );
}
