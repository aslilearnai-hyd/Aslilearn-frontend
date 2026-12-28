import { useState } from 'react';
import { Check, ChevronDown, ChevronLeft, ChevronRight, RotateCcw, X } from 'lucide-react';
import { getProtectedFileOpenUrl } from '@/lib/api-config';
import { Button, Card, Chip, Head, Meter } from '../kit/basics';
import { LETTERS } from './question';
import { MathText } from '../kit/MathText';
import { plural } from '../lib/text';
import type { Answer, Ask, Part } from './answer-parts';
import './question.css';
import './answer.css';

type Of<K extends Part['kind']> = Extract<Part, { kind: K }>;

/** Text as it was written; lines with bars are a table. */
function Prose({ text, subject }: { text: string; subject?: string }) {
  const blocks = text.split(/\n(?=[^|])|(?<=[^|\s][ \t]*)\n(?=\|)/).filter((b) => b.trim());
  return <>{blocks.map((block, i) => {
    if (!/^\s*\|.*\|/.test(block)) return <p key={i}><MathText text={block.replace(/^\s*[-*•]\s+/, '• ')} subject={subject} /></p>;
    const [head, ...rows] = block.split('\n').map((l) => l.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim())).filter((r) => !r.every((c) => /^:?-*:?$/.test(c)));
    return head && <div key={i} className="answer-table"><table className="match"><thead><tr>{head.map((c, k) => <th key={k} scope="col"><MathText text={c} subject={subject} /></th>)}</tr></thead><tbody>{rows.map((r, n) => <tr key={n}>{head.map((_, k) => <td key={k}><MathText text={r[k] ?? ''} subject={subject} /></td>)}</tr>)}</tbody></table></div>;
  })}</>;
}

function Told({ part, subject }: { part: Exclude<Part, Of<'asks'> | Of<'cards'>>; subject?: string }) {
  const say = (t: string) => <MathText text={t} subject={subject} />;
  return (
    <section className="told">
      {part.title && <h3>{part.title}</h3>}
      {part.kind === 'text' ? <Prose text={part.text} subject={subject} />
        : part.kind === 'terms' ? <dl>{part.terms.map((t, i) => <div key={i}>{t.name && <dt>{say(t.name)}</dt>}<dd>{say(t.text)}</dd></div>)}</dl>
          : part.kind === 'steps' ? <ol className="helps">{part.items.map((t, i) => <li key={i}>{say(t)}</li>)}</ol>
            : <ul className="rules">{part.items.map((t, i) => <li key={i}>{say(t)}</li>)}</ul>}
    </section>
  );
}

/** Small cards: think, turn, and say whether you knew it. The ones you did not know come again. */
function Deck({ part, subject }: { part: Of<'cards'>; subject?: string }) {
  const all = part.cards.map((_, i) => i);
  const [round, setRound] = useState(all), [at, setAt] = useState(0), [back, setBack] = useState(false), [known, setKnown] = useState<number[]>([]);
  const go = (to: number) => { setAt(to); setBack(false); };
  const start = (cards: number[], keep: number[]) => { setRound(cards); setKnown(keep); go(0); };
  const say = (knew: boolean) => { setKnown(knew ? [...new Set([...known, round[at]])] : known.filter((k) => k !== round[at])); go(at + 1); };
  const left = all.filter((i) => !known.includes(i)), card = part.cards[round[at]];
  return (
    <Card className="deck">
      <Head title={part.title} note={card ? `Card ${at + 1} of ${round.length}` : undefined}><Chip tone="ok">{known.length} known</Chip></Head>
      <Meter value={(at / round.length) * 100} label={`${at} of ${round.length} cards done`} />
      {card ? <>
        <button type="button" className={`deck-card ${back ? 'deck-back' : ''}`} onClick={() => setBack(!back)}>
          <small>{back ? 'Answer' : 'Question'}</small>
          <span aria-live="polite"><MathText text={back ? card.back : card.front} subject={subject} /></span>
          <small>{back ? 'Tap to see the question' : 'Tap to see the answer'}</small>
        </button>
        <div className="deck-steps">
          <Button look="plain" icon={ChevronLeft} disabled={!at} onClick={() => go(at - 1)}>Back</Button>
          {back ? <span><Button look="plain" icon={RotateCcw} onClick={() => say(false)}>Not yet</Button><Button icon={Check} onClick={() => say(true)}>I knew it</Button></span>
            : <Button look="plain" onClick={() => go(at + 1)}>Skip<ChevronRight aria-hidden="true" /></Button>}
        </div>
      </> : (
        <div className="deck-end" role="status">
          <h3>{left.length ? `You know ${known.length} of ${all.length} cards` : 'You know all the cards'}</h3>
          <p className="soft">{left.length ? 'Go through the others once more.' : 'Come back tomorrow and see if you still do.'}</p>
          <span>{left.length > 0 && known.length > 0 && <Button onClick={() => start(left, known)}>{`Only the other ${left.length}`}</Button>}<Button look={left.length && known.length ? 'plain' : 'main'} onClick={() => start(all, [])}>All cards again</Button></span>
        </div>
      )}
    </Card>
  );
}

const rights = (a: Ask) => a.options.flatMap((o, i) => (o.right ? [i] : []));
const good = (a: Ask, picked: number[]) => { const r = rights(a); return r.length === picked.length && r.every((i) => picked.includes(i)); };

/** `wait`: a test, nothing is shown before the end. Otherwise a choice is answered at once. */
function Asked({ a, n, name, subject, picked, onPick, wait, ended }: { a: Ask; n: number; name: string; subject?: string; picked: number[]; onPick: (p: number[]) => void; wait?: boolean; ended: boolean }) {
  const [open, setOpen] = useState(false), many = rights(a).length, canCheck = many > 0;
  const solved = wait ? ended : canCheck && picked.length >= many, shown = solved || open || (ended && !canCheck);
  const say = (t: string) => <MathText text={t} subject={subject} />;
  const pick = (i: number) => onPick(many > 1 ? (picked.includes(i) ? picked.filter((p) => p !== i) : [...picked, i]) : [i]);
  return (
    <li className="ask">
      <div className="ask-head"><b className="step-number" aria-hidden="true">{n}</b><p className="question-text"><span className="only-readers">Question {n}: </span>{say(a.text)}</p>{a.marks > 0 && <small className="soft">{plural(a.marks, 'mark')}</small>}</div>
      {a.image && <img className="figure" src={getProtectedFileOpenUrl(a.image, 'figure')} alt="Picture of this question" />}
      {a.pairs.length > 0 && <table className="match"><thead><tr><th scope="col">Column 1</th><th scope="col">Column 2</th></tr></thead><tbody>{a.pairs.map((p, i) => <tr key={i}><td><b>{i + 1}.</b> {say(p.left)}</td><td><b>{LETTERS[i].toLowerCase()}.</b> {say(p.right)}</td></tr>)}</tbody></table>}
      {a.options.length > 0 && !solved && (
        <fieldset className="choices">
          <legend>{many > 1 ? `Choose ${many} answers` : 'Choose one answer'}</legend>
          {a.options.map((o, i) => <label key={i}><input type={many > 1 ? 'checkbox' : 'radio'} name={name} checked={picked.includes(i)} onChange={() => pick(i)} /><b aria-hidden="true">{LETTERS[i]}</b>{say(o.text)}</label>)}
        </fieldset>
      )}
      <div aria-live="polite">
        {a.options.length > 0 && solved && (
          <ul className="choices choices-solved">{a.options.map((o, i) => {
            const own = picked.includes(i);
            return <li key={i} className={o.right ? 'is-right' : own ? 'is-wrong' : ''}><b aria-hidden="true">{LETTERS[i]}</b>{say(o.text)}{(o.right || own) && <small>{o.right ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}{own && o.right ? 'Your answer, right' : o.right ? 'Right answer' : 'Your answer'}</small>}</li>;
          })}</ul>
        )}
        {shown && (a.why || (!canCheck && a.answer)) && <div className="why"><h3>{canCheck ? 'Why' : 'Answer'}</h3>{!canCheck && a.answer && <Prose text={a.answer} subject={subject} />}{a.why && <Prose text={a.why} subject={subject} />}</div>}
      </div>
      {!shown && !canCheck && !wait && a.answer && <Button look="quiet" small onClick={() => setOpen(true)}>Show the answer</Button>}
    </li>
  );
}

/** Everything one AI tool made. `test`: the answers come at the end, with a score. */
/** `test`: the answers open at the end. `solved`: they are open from the start, for a teacher. */
export function AnswerView({ answer, subject, test, solved }: { answer: Answer; subject?: string; test?: boolean; solved?: boolean }) {
  const [picked, setPicked] = useState<Record<string, number[]>>({}), [ended, setEnded] = useState(false);
  const main = answer.parts.filter((p) => !p.more), extra = answer.parts.filter((p) => p.more) as Parameters<typeof Told>[0]['part'][];
  // parts to read that stand together share one card
  const groups = main.reduce<Part[][]>((all, p) => { const last = all[all.length - 1], alone = (x: Part) => x.kind === 'asks' || x.kind === 'cards'; if (last && !alone(p) && !alone(last[0])) last.push(p); else all.push([p]); return all; }, []);
  const judged = main.flatMap((p, g) => (p.kind === 'asks' ? p.asks.map((a, i) => ({ a, key: `${g}-${i}` })) : [])).filter(({ a }) => rights(a).length), score = judged.filter(({ a, key }) => good(a, picked[key] ?? [])).length;
  let n = 0;
  return (
    <div className="answer">
      {groups.map((group) => {
        const [p] = group, at = main.indexOf(p);
        if (p.kind === 'cards') return <Deck key={at} part={p} subject={subject} />;
        if (p.kind !== 'asks') return <Card key={at} className={group.length > 1 ? 'told-page' : ''}>{group.map((t, i) => <Told key={i} part={t as Parameters<typeof Told>[0]['part']} subject={subject} />)}</Card>;
        return (
          <Card key={at}>
            <Head title={p.title} note={plural(p.asks.length, 'question')} />
            <ol className="asks">{p.asks.map((a, i) => { const key = `${at}-${i}`; n += 1; return <Asked key={key} a={a} n={n} name={`ask-${key}`} subject={subject} picked={picked[key] ?? []} onPick={(v) => setPicked({ ...picked, [key]: v })} wait={test || solved} ended={ended || Boolean(solved)} />; })}</ol>
          </Card>
        );
      })}
      {test && n > 0 && (
        <Card className="test-end">
          {ended ? <><div role="status"><h2>{judged.length ? `${score} of ${judged.length} right` : 'The answers are open'}</h2><p className="soft">{judged.length < n ? 'Compare your written answers with the answers above.' : 'Read why at each question.'}</p></div><Button look="plain" icon={RotateCcw} onClick={() => { setPicked({}); setEnded(false); }}>Try again</Button></>
            : <><div><h2>Finished?</h2><p className="soft">{judged.length ? `You have chosen ${judged.filter(({ key }) => picked[key]?.length).length} of ${judged.length} answers.` : 'Write your answers on paper first.'}</p></div><Button icon={Check} onClick={() => setEnded(true)}>Check my answers</Button></>}
        </Card>
      )}
      {extra.length > 0 && <details className="card answer-more"><summary>More about this<ChevronDown aria-hidden="true" /></summary><div className="told-page">{extra.map((p, i) => <Told key={i} part={p} subject={subject} />)}</div></details>}
    </div>
  );
}
