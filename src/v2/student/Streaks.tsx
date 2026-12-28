import { useMemo } from 'react';
import { useUser } from '../data/session';
import { open } from '../frame/access';
import { Sheet } from '../frame/Frame';
import { Boxes, Card, Chip, Head, Row } from '../kit/basics';
import { Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { Activity } from './Activity';
import { useDailyQuiz, useFullResults, useQuizzes, useSubjects, useWeek } from './data';
import { badges, chapters } from './progress-rules';
import { QuizStreak } from './QuizStreak';

/** Days in a row, study time and badges. All of it comes from what the server knows. */
export default function Streaks() {
  const user = useUser(), quiz = useQuizzes(), daily = useDailyQuiz(), active = useWeek(), results = useFullResults(), { subjects } = useSubjects();
  const next = { quizzes: quiz.quizzes, daily: daily.data, loading: quiz.loading || daily.isPending, failed: quiz.failed || (daily.isError && !daily.data), retry: () => { quiz.retry(); void daily.refetch(); } };
  const strong = useMemo(() => chapters(results.data ?? [], subjects).flatMap((s) => s.list).filter((c) => c.level === 'strong').length, [results.data, subjects]);
  const quizzes = quiz.quizzes.filter((q) => q.percent !== null).length + (daily.data?.history?.length ?? 0);
  const ready = active.data && results.data && !next.loading, failed = [active, results].some((q) => q.isError && !q.data);
  return (
    <Sheet>
      {open({ feature: 'Quiz' }, user) && <QuizStreak next={next} />}
      <Activity />
      <Card>
        <Head title="Badges" note="You keep a badge for exams, quizzes and chapters. Days in a row start again after a break." />
        {ready ? <Boxes>{badges({ exams: new Set(results.data!.map((r) => r.examId)).size, quizzes, days: active.data!.streak, strong }).map((b) => (
          <Row key={b.title} lead={<Thing name="trophy" tone={b.earned ? 'ok' : 'info'} />} title={b.title} note={b.earned ? undefined : b.note}>{b.earned && <Chip tone="ok">Earned</Chip>}</Row>
        ))}</Boxes> : failed ? <Failed what="Your badges" onRetry={() => { void active.refetch(); void results.refetch(); }} /> : <Loading label="Loading your badges" />}
      </Card>
    </Sheet>
  );
}
