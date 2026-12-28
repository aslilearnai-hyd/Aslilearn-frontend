import { format, parseISO } from 'date-fns';
import { useMemo } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, useSearch } from 'wouter';
import { computeQuizPlayStats } from '@/lib/quiz-play-stats';
import { useData, type ApiError } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Boxes, buttonClass, Card, Chip, Head, Row, Stats } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { plural } from '../lib/text';
import { useDailyQuiz, useQuizzes } from './data';
import { paperLines, toneOf, type Attempt } from './paper';
import { SolvedCard } from './SolvedCard';
import { QuizStreak, reviewPath } from './QuizStreak';
import { chosenThen, fromBank, type DailyReview } from './quiz-rules';
import type { Quiz } from './rules';
import { Score } from './Score';

const LIST = '/iq-rank-boost-subjects', day = (key: string) => format(parseISO(key), 'EEEE, d MMMM');
const back = <Link href={LIST} className={buttonClass('plain')}><ArrowLeft aria-hidden="true" />All quizzes</Link>;

/** The answers of one finished daily quiz, as the server keeps them. */
function Review({ date }: { date: string }) {
  const { data, isError, error, refetch } = useData<DailyReview>(`/api/student/daily-quiz-result/${date}`, { retry: 1 });
  const lines = useMemo(() => (data ? paperLines({ questions: data.questions.map(fromBank), result: { answers: chosenThen(data.questions) } as unknown as Attempt }) : []), [data]);
  if (!data) return <Card>{(error as ApiError | null)?.status === 404 ? <Empty picture="bulb" title="No quiz on this day" text="Only finished daily quizzes are saved."/> : isError ? <Failed what="This quiz" onRetry={() => void refetch()} /> : <Loading rows={4} label="Loading your answers" />}</Card>;
  const known = data.correctCount === 0 || data.questions.some((q) => q.userAnswer);
  return (
    <>
      <Score percent={data.score ?? (data.correctCount / data.totalQuestions) * 100} title={`${data.correctCount} of ${data.totalQuestions} right`}>
        <p>{!lines.length ? 'The questions of this day are not saved any more.' : !known ? 'What you chose was not saved on this day. These are the right answers.' : [data.incorrectCount && `${data.incorrectCount} wrong`, data.unattempted && `${data.unattempted} left out`].filter(Boolean).join(', ') || 'Every answer is right. Well done.'}</p>
      </Score>
      {lines.map((l) => <SolvedCard key={l.q._id} line={l} known={known} />)}
    </>
  );
}

const QuizRow = ({ quiz: q, last }: { quiz: Quiz; last?: number }) => (
  <Row href={q.path} lead={<Thing name="bulb" />} title={q.title} note={[q.subject, q.questions > 0 && plural(q.questions, 'question'), last !== undefined && `your last ${q.subject} quiz: ${Math.round(last)}%`].filter(Boolean).join(', ')}>
    {q.percent !== null ? <Chip tone={toneOf(q.percent)}>{q.percent}%</Chip> : null}
  </Row>
);

export default function Quizzes() {
  const date = new URLSearchParams(useSearch()).get('review') ?? '', shown = /^\d{4}-\d{2}-\d{2}$/.test(date);
  const { quizzes, ...list } = useQuizzes(), daily = useDailyQuiz(), results = useData<{ subjectName: string; score: number }[]>('/api/student/iq-rank-quiz-results').data;
  const next = { quizzes, daily: daily.data, loading: list.loading || daily.isPending, failed: list.failed || (daily.isError && !daily.data), retry: () => { list.retry(); void daily.refetch(); } };
  if (shown) return <Sheet title="Daily quiz" note={day(date)} actions={back}><Review key={date} date={date} /></Sheet>;
  const others = quizzes.filter((q) => !q.daily), bank = others.filter((q) => !q.path.startsWith('/quiz/')), given = others.filter((q) => q.path.startsWith('/quiz/')), history = daily.data?.history ?? [];
  const play = computeQuizPlayStats(daily.data, (results ?? []).map((r) => r.score)), last = new Map((results ?? []).map((r) => [r.subjectName, r.score]));
  return (
    <Sheet>
      <QuizStreak next={next} />
      {!next.loading && !next.failed && (
        <>
          <Stats items={[
            { value: play.accuracy || history.length ? `${play.accuracy}%` : '–', title: 'Right answers', note: 'In your last quizzes', picture: 'chart' },
            { value: String(play.xp), title: 'Points', note: `Level ${play.level}, ${play.xpProgress}% to the next`, picture: 'trophy' },
          ]} />
          {given.length > 0 && <Card><Head title="From your teacher"><Chip>{given.length}</Chip></Head><Boxes>{given.map((q) => <QuizRow key={q.id} quiz={q} />)}</Boxes></Card>}
          <Card><Head title="More quizzes" />{bank.length ? <Boxes>{bank.map((q) => <QuizRow key={q.id} quiz={q} last={q.subject ? last.get(q.subject) : undefined} />)}</Boxes> : <Empty picture="bulb" title="No other quizzes now" text="New quizzes for your class show here." />}</Card>
          {history.length > 0 && <Card><Head title="Your daily quizzes" note="Open a day to see the answers." /><Boxes>{history.map((h) => <Row key={h.dateKey} href={reviewPath(h.dateKey)} lead={<Thing name="calendar" />} title={day(h.dateKey)} note={h.totalQuestions ? `${h.correctCount ?? 0} of ${h.totalQuestions} right` : undefined}>{h.score !== null && <Chip tone={toneOf(h.score)}>{h.score}%</Chip>}</Row>)}</Boxes></Card>}
        </>
      )}
    </Sheet>
  );
}
