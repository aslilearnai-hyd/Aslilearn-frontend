import { useEffect, useRef } from 'react';
import { isGiven, type Answers, type Question } from '../shared/question';
import { parts } from './exam-rules';

const NONE: number[] = [];
/** All numbers of the paper: which are answered, which are marked to look at again. */
export function Numbers({ questions, answers, marked = NONE, at, onPick }: { questions: Question[]; answers: Answers; marked?: number[]; at: number; onPick: (at: number) => void }) {
  const given = questions.filter((q) => isGiven(answers[q._id])).length, sections = parts(questions), groups = sections.length ? sections : [{ name: '', from: 0, to: questions.length - 1 }];
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = box.current!, now = el.querySelector<HTMLElement>('[aria-current]'); if (now) el.scrollTo({ top: now.offsetTop - el.clientHeight / 2 }); }, [at]);
  return (
    <div className="numbers-panel">
      <ul className="numbers-key"><li className="n-given">{given} answered</li><li className="n-open">{questions.length - given} open</li>{marked !== NONE && <li className="n-marked">{marked.length} marked</li>}</ul>
      <div ref={box} className="numbers-list">
        {groups.map((g) => (
          <section key={g.from}>
            {g.name && <h3>{g.name}</h3>}
            <ol>{questions.slice(g.from, g.to + 1).map((q, i) => {
              const n = g.from + i, later = marked.includes(n), has = isGiven(answers[q._id]);
              return <li key={q._id}><button type="button" className={`${has ? 'n-given' : 'n-open'} ${later ? 'n-marked' : ''}`} aria-current={n === at ? 'true' : undefined} aria-label={`Question ${n + 1}, ${has ? 'answered' : 'open'}${later ? ', marked' : ''}`} onClick={() => onPick(n)}>{n + 1}</button></li>;
            })}</ol>
          </section>
        ))}
      </div>
    </div>
  );
}
