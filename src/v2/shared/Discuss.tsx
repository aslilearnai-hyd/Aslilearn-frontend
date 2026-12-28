import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, X } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import { Button, buttonClass, Card } from '../kit/basics';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { stateOf, type Exam } from './exam';
import { NoPictures, Picks, useAnalytics, type Who } from './ExamReview';
import type { Answer } from './question';
import { Asked, Choose } from './QuestionView';
import './exam-review.css';

/** The paper on the big screen, one question after the other. No name of a student stands here. */
export function Discuss({ exam, url, who, here, back }: { exam: Exam; url: string; who: Who; here: string; back: string }) {
  const { data, all: found, isError, refetch } = useAnalytics(url, who), all = found?.questions;
  const q = new URLSearchParams(useSearch()), [, go] = useLocation(), [said, setSaid] = useState<Record<number, Answer>>({}), [open, setOpen] = useState(false);
  const last = (all?.length ?? 1) - 1, at = Math.min(last, Math.max(0, (Number(q.get('q')) || 1) - 1)), told = all?.[at], ready = stateOf(exam) === 'over';
  const step = (n: number) => { if (n < 0 || n > last) return; setOpen(false); q.set('q', String(n + 1)); go(`${here}?${q}`, { replace: true }); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, [role=combobox], [role=listbox]')) return; // there the arrows choose
      if (e.key === 'ArrowRight') step(at + 1); else if (e.key === 'ArrowLeft') step(at - 1);
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  });
  return (
    <div className="discuss">
      <header className="discuss-bar">
        <h1>{exam.title}</h1>
        {all && ready && <Select hideLabel label="Question" value={String(at)} onChange={(v) => step(Number(v))}
          options={all.map((t, i) => ({ value: String(i), label: `Question ${t.n} of ${all.length}` }))} />}
        <Link href={back} className={buttonClass('plain')}><X aria-hidden="true" />Close</Link>
      </header>
      <p className="only-readers" aria-live="polite">{told && ready ? `Question ${told.n} of ${all!.length}` : ''}</p>
      {!ready ? <Card><Empty picture="clock" title="The exam is not over yet" text="You can discuss it when nobody can write it any more." /></Card>
        : !told ? <Card>{isError ? <Failed what="The paper" onRetry={() => void refetch()} /> : data ? <Empty picture="paper" title="No questions" text="This exam has no questions." />
          : <Loading rows={6} label="Loading the paper" />}</Card>
        : <Card key={told.n}>
            <Asked q={told.q} />
            <NoPictures />
            {open ? <Picks of={told} /> : <Choose q={told.q} answer={said[told.n]} onAnswer={(a) => setSaid({ ...said, [told.n]: a })} />}
          </Card>}
      {told && ready && (
        <div className="discuss-steps">
          <Button look="plain" icon={ArrowLeft} disabled={at === 0} onClick={() => step(at - 1)}>Before</Button>
          <Button icon={open ? EyeOff : Eye} onClick={() => setOpen(!open)}>{open ? 'Hide the answer' : 'Show the answer'}</Button>
          <Button look="plain" disabled={at === last} onClick={() => step(at + 1)}>Next<ArrowRight aria-hidden="true" /></Button>
        </div>
      )}
    </div>
  );
}
