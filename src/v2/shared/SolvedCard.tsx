import type { ReactNode } from 'react';
import { Card, Chip, Head } from '../kit/basics';
import { MathText } from '../kit/MathText';
import type { Tone } from '../lib/dates';
import { spent } from '../lib/text';
import type { SolvedLine } from './exam-review';
import type { Status } from './question';
import { Asked, Solved } from './QuestionView';

const STATUS: Record<Status, { text: string; tone: Tone }> = {
  right: { text: 'Right', tone: 'ok' }, wrong: { text: 'Wrong', tone: 'bad' }, left: { text: 'Left out', tone: 'info' },
};
export const statusOf = (l: Pick<SolvedLine, 'status'>) => STATUS[l.status];
/** A finished question on its own card: what was asked, chosen and right, and why. `known` false: the answers were not saved. `children`: more help. */
export function SolvedCard({ line: { n, q, yours, status, time, chapter }, known = true, own, children }: {
  line: SolvedLine; known?: boolean; own?: string; children?: ReactNode;
}) {
  const { text, tone } = STATUS[status];
  return (
    <Card className="solved">
      <Head title={`Question ${n}`} note={[chapter, time > 0 && spent(time)].filter(Boolean).join(', ') || undefined}>
        {known && <Chip tone={tone}>{text}</Chip>}
      </Head>
      <Asked q={q} /><Solved q={q} yours={yours} status={status} own={own} />
      {q.explanation?.trim() && <div className="why"><h3>Why</h3><p><MathText text={q.explanation} subject={q.subject} /></p></div>}
      {children}
    </Card>
  );
}
