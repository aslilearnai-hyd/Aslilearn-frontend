import { Link } from 'wouter';
import { Sparkles } from 'lucide-react';
import { buttonClass } from '../kit/basics';
import type { SolvedLine } from '../shared/exam-review';
import { SolvedCard as Solved } from '../shared/SolvedCard';
import { useVidya, vidyaLink } from './vidya';

/** A finished question, and Vidya to explain it when it was not right. */
export function SolvedCard({ line, known }: { line: SolvedLine; known?: boolean }) {
  const { q, status } = line, vidya = useVidya() && status !== 'right';
  return (
    <Solved line={line} known={known}>
      {vidya && <Link className={buttonClass('quiet', true)} href={vidyaLink(`Explain this question step by step. ${q.questionText || q.assertionText || ''}`.slice(0, 900))}><Sparkles aria-hidden="true" />Ask Vidya</Link>}
    </Solved>
  );
}
