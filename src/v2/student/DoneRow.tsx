import { format } from 'date-fns';
import { Chip, Row } from '../kit/basics';
import { Thing } from '../kit/Thing';
import type { Taken } from './exam-rules';
import { grade, toneOf } from './paper';
import type { Result } from './rules';

export const resultPath = (r: Pick<Result, '_id' | 'examId'>) => `/student/exam-result?exam=${r.examId}&result=${r._id}`;

/** One finished exam: its best try. */
export function DoneRow({ taken: { title, tries, rank } }: { taken: Taken }) {
  const best = tries.reduce((a, b) => (b.percentage > a.percentage ? b : a));
  return (
    <Row href={resultPath(tries[0])} lead={<Thing name="certificate" />} title={title}
      note={[format(new Date(best.completedAt), 'EEE, d MMM'), best.totalQuestions && `${best.correctAnswers ?? 0} of ${best.totalQuestions} right`, `${best.obtainedMarks} of ${best.totalMarks} marks`, rank && `rank ${rank.rank} of ${rank.totalStudents}`, tries.length > 1 && `best of ${tries.length} tries`].filter(Boolean).join(', ')}>
      <Chip tone={toneOf(best.percentage)}>{Math.round(best.percentage)}% right, {grade(best.percentage)}</Chip>
    </Row>
  );
}
