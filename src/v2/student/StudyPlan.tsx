import { Link } from 'wouter';
import { capAdaptiveRecommendationsPerSubject } from '@/utils/adaptive-recommendations-display';
import { useData } from '../data/api';
import { Card, Chip, Head, Tiles } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectIcon } from '../kit/Thing';
import { plural } from '../lib/text';

type Item = { kind: string; _id: string; title: string; displayType: string; navigatePath?: string; examId?: string; relevance?: number };
type Weak = { subjectId: string; subjectName: string; examScorePercent: number; weakTopicCount: number; priority: 'High' | 'Medium' | 'Low'; focusChapters: { chapter: string; wrong?: number; skipped?: number; navigatePath?: string }[]; recommendedContent: Item[] };
type Plan = { cards: Weak[]; dailyPlan?: { focusTopic: string; steps: { key: string; title: string; description: string; navigatePath: string }[] } | null };

const itemPath = (c: Weak, i: Item) => (i.examId ? `/student-exams?examId=${i.examId}` : i.navigatePath || `/subject/${c.subjectId}?item=${i._id}`);
const missed = (c: Weak['focusChapters'][number]) => [c.wrong ? `${c.wrong} wrong` : '', c.skipped ? `${c.skipped} skipped` : ''].filter(Boolean).join(', ') || 'from your exams';
const TONE = { High: 'warn', Medium: 'info', Low: 'info' } as const;

/** The server sends long English sentences; a pupil of class 6 reads these. */
const STEP: Record<string, (topic: string) => [string, string]> = {
  understand: (topic) => [`Understand ${topic}`, 'Read a short explanation of the part you got wrong.'],
  practice: () => ['Answer new questions', 'See if the idea is clear now.'],
  test: () => ['Take a short mock test', 'With a clock, like in the exam.'],
};

/** What to study, worked out from the wrong answers in exams. */
export function StudyPlan() {
  const { data, isPending, isError, refetch } = useData<Plan>('/api/student/adaptive-learning');
  const plan = data?.dailyPlan;
  const wrong = data?.cards.some((c) => c.weakTopicCount > 0);
  return (
    <Card>
      <Head title={plan ? `Today’s plan: ${plan.focusTopic}` : 'Your study plan'} note={plan ? (wrong ? 'Chosen from the questions you got wrong.' : 'A good place to start. After your next exam it follows your wrong answers.') : undefined} />
      {isPending ? <Loading label="Reading your exam results" /> : isError ? <Failed what="Your plan" onRetry={() => void refetch()} />
        : !data.cards.length ? <Empty picture="chart" title="Your plan starts after an exam" text="We look at the questions you got wrong and pick the lessons that help with them." /> : (
          <>
            {plan && <Tiles as="ol" className="steps">{plan.steps.map((s, i) => {
              const [title, text] = STEP[s.key]?.(plan.focusTopic) ?? [s.title, s.description];
              return <li key={s.key}><Link href={s.navigatePath}><i aria-hidden="true">{i + 1}</i><span><h3>{title}</h3><p className="soft">{text}</p></span></Link></li>;
            })}</Tiles>}
            <Tiles as="ul" slide className="weak">
              {data.cards.map((c) => (
                  <li key={c.subjectId}>
                    <div className="weak-head"><SubjectIcon name={c.subjectName} /><div><div><h3>{c.subjectName}</h3><Chip tone={TONE[c.priority]}>{c.priority} priority</Chip></div><p className="soft">{Math.round(c.examScorePercent)}% in exams, {c.weakTopicCount ? plural(c.weakTopicCount, 'weak topic') : 'no weak topics yet'}</p></div></div>
                    <ul className="weak-links">
                      {c.focusChapters.slice(0, 3).map((f) => <li key={f.chapter}><Link href={f.navigatePath ?? `/subject/${c.subjectId}?focus=${encodeURIComponent(f.chapter)}`}><b>{f.chapter}</b><small>{missed(f)}</small></Link></li>)}
                      {capAdaptiveRecommendationsPerSubject(c.recommendedContent).map((i) => <li key={i._id}><Link href={itemPath(c, i)}><b>{i.title}</b><small>{i.displayType}</small></Link></li>)}
                    </ul>
                  </li>
              ))}
            </Tiles>
          </>
        )}
    </Card>
  );
}
