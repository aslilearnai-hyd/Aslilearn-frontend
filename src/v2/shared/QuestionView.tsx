import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { resolveAssertionReasonDisplay } from '@/lib/exam-text-normalize';
import { TextField } from '../kit/Field';
import { Button } from '../kit/basics';
import { MathText } from '../kit/MathText';
import { pictureUrl } from './files';
import { LETTERS, choices, chosen, kindOf, asNumber, pick, rightOnes, type Answer, type Cell, type Question, type Status } from './question';
import './question.css';


/** A picture of the paper. When it does not come, the student must know that something is missing. */
function Figure({ src }: { src: string }) {
  const [tries, setTries] = useState(0), [broken, setBroken] = useState(false);
  if (broken) return <p className="figure-lost" role="alert">The picture of this question did not load. <Button look="quiet" small onClick={() => { setTries(tries + 1); setBroken(false); }}>Load it again</Button></p>;
  return <img key={tries} className="figure" src={pictureUrl(src)} alt="Picture of this question" onError={() => setBroken(true)} />;
}

function Columns({ one, two, subject }: { one: Cell[]; two: Cell[]; subject?: string }) {
  const cell = (c: Cell | undefined, own: string) => c && <><b>{(c.key || own).replace(/\.$/, '')}.</b> <MathText text={(c.text ?? '').trim().replace(/[,;]\s*$/, '')} subject={subject} /></>;
  return (
    <table className="match">
      <thead><tr><th scope="col">Column 1</th><th scope="col">Column 2</th></tr></thead>
      <tbody>{Array.from({ length: Math.max(one.length, two.length) }, (_, i) => <tr key={i}><td>{cell(one[i], LETTERS[i])}</td><td>{cell(two[i], String(i + 1))}</td></tr>)}</tbody>
    </table>
  );
}

/** Everything that is asked: shared text, the question, assertion and reason, picture, columns. */
export function Asked({ q }: { q: Question }) {
  const both = resolveAssertionReasonDisplay(q), hasBoth = Boolean(both.assertion && both.reason), shared = q.sharedMatterText?.trim(), { subject } = q;
  return (
    <div className="asked">
      {shared && !(hasBoth && shared.includes(both.assertion)) && <div className="shared"><h3>Read this first</h3><p><MathText text={shared} subject={subject} /></p></div>}
      {both.showQuestionText && <p className="question-text"><MathText text={both.questionText} subject={subject} /></p>}
      {hasBoth && <dl className="reasoning"><div><dt>Assertion</dt><dd><MathText text={both.assertion} subject={subject} /></dd></div><div><dt>Reason</dt><dd><MathText text={both.reason} subject={subject} /></dd></div></dl>}
      {q.questionImage && <Figure key={q._id} src={q.questionImage} />}
      {Boolean(q.matchColumnI?.length || q.matchColumnII?.length) && <Columns one={q.matchColumnI ?? []} two={q.matchColumnII ?? []} subject={subject} />}
      {q.questionType === 'match_following' && !q.matchColumnI?.length && !q.matchColumnII?.length && <p className="soft">The two columns are not shown here.</p>}
    </div>
  );
}

/** What is half written, or is no number, stays in the box and is not an answer yet. */
function NumberBox({ label, answer, onAnswer, locked }: { label: string; answer: string; onAnswer: (a: string) => void; locked?: boolean }) {
  const [typed, setTyped] = useState(answer), text = (asNumber(typed) ?? '') === answer ? typed : answer; // the answer was cleared from outside
  const write = (t: string) => { setTyped(t); onAnswer(asNumber(t) ?? ''); };
  const strange = asNumber(text) === null && !/^\s*[-−–]?\.?\s*$/.test(text);
  return (
    <div className="number-answer">
      <TextField label={label} error={strange ? 'Write one number, for example 12, -3 or 4.5. This is not an answer yet.' : undefined} inputMode="decimal" autoComplete="off" value={text} disabled={locked} onChange={(e) => write(e.target.value)} />
      {/* the number keys of an iPhone have no minus */}
      <Button look="plain" disabled={locked} aria-label="Change between plus and minus" onClick={() => write(/^\s*[-−–]/.test(text) ? text.replace(/^\s*[-−–]/, '') : `-${text}`)}>+/−</Button>
    </div>
  );
}

/** Options to choose from, or a box for a number. Native radio buttons and tick boxes, so the arrow keys work. */
export function Choose({ q, answer, onAnswer, locked }: { q: Question; answer: Answer | undefined; onAnswer: (a: Answer) => void; locked?: boolean }) {
  const { how } = kindOf(q), many = q.questionType === 'multiple';
  if (q.questionType === 'integer') return <NumberBox key={q._id} label={how} answer={typeof answer === 'string' ? answer : ''} onAnswer={onAnswer} locked={locked} />;
  if (q.questionType === 'text') return <div className="number-answer"><TextField label={how} autoComplete="off" value={typeof answer === 'string' ? answer : ''} disabled={locked} onChange={(e) => onAnswer(e.target.value)} /></div>;
  const on = Array.isArray(answer) ? answer : [answer];
  return (
    <fieldset className="choices" disabled={locked}>
      <legend>{how}</legend>
      {choices(q).map(({ text, value }, i) => (
        <label key={value + i}>
          <input type={many ? 'checkbox' : 'radio'} name={q._id} checked={on.includes(value)} onChange={() => onAnswer(pick(q, answer, value))} />
          <b aria-hidden="true">{LETTERS[i]}</b><MathText text={text || `Option ${LETTERS[i]}`} subject={q.subject} />
        </label>
      ))}
    </fieldset>
  );
}

const said = (a: unknown) => (Array.isArray(a) ? a.join(', ') : String(a ?? ''));
/** The same question after the exam: what was chosen and what is right. Without `status` nobody answered: only what is right. `own`: what the chosen answer is called. */
export function Solved({ q, yours, status, own: called = 'Your answer' }: { q: Question; yours?: Answer; status?: Status; own?: string }) {
  const options = choices(q), mine = chosen(q, yours), right = rightOnes(q);
  if (!options.length || (status && status !== 'left' && !mine.length) || !right.length) {
    return (
      <dl className="answers">
        {status && <div><dt>{called}</dt><dd className={status === 'right' ? 'mark-ok' : status === 'wrong' ? 'mark-bad' : ''}>{status === 'left' ? 'Left out' : <MathText text={said(yours)} subject={q.subject} />}</dd></div>}
        {status !== 'right' && said(q.correctAnswer) && <div><dt>Right answer</dt><dd><MathText text={said(q.correctAnswer)} subject={q.subject} /></dd></div>}
      </dl>
    );
  }
  return (
    <ul className="choices choices-solved">
      {options.map(({ text }, i) => {
        const good = right.includes(i), own = mine.includes(i);
        return (
          <li key={i} className={good ? 'is-right' : own ? 'is-wrong' : ''}>
            <b aria-hidden="true">{LETTERS[i]}</b><MathText text={text || `Option ${LETTERS[i]}`} subject={q.subject} />
            {(good || own) && <small>{good ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}{own && good ? `${called}, right` : good ? 'Right answer' : called}</small>}
          </li>
        );
      })}
    </ul>
  );
}
