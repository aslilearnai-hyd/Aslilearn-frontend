import { Fragment, type ReactNode } from 'react';
import { mathTokenParts, normalizeChatStructure, splitInline, type InlinePart } from '@/lib/chat-text-normalize';
import { MathText } from '../kit/MathText';
import { POINT, blocks, marks } from './reply-rules';
import './reply.css';

const draw = (parts: InlinePart[]): ReactNode[] => parts.map((p, i) => (p.kind === 'math' ? <MathText key={i} text={`$${mathTokenParts(p.token).expression.trim()}$`} /> : p.kind === 'bold' ? <strong key={i}>{draw(p.parts)}</strong> : <Fragment key={i}>{marks(p.text).map((m, k) => ('code' in m ? <code key={k}>{m.code}</code> : 'slant' in m ? <em key={k}>{m.slant}</em> : m.text))}</Fragment>));
const inline = (text: string) => draw(splitInline(text));
const NUMBER = /^\s*(\d{1,2})[.)]\s+(?=\S)/, HEAD = /^\s*#{1,4}\s+/;

function Words({ text }: { text: string }) {
  const out: ReactNode[] = [], lines = normalizeChatStructure(text).split('\n').filter((l) => l.trim());
  for (let i = 0; i < lines.length; i++) {
    if (POINT.test(lines[i])) {
      const from = i; while (i + 1 < lines.length && POINT.test(lines[i + 1])) i++;
      out.push(<ul key={from} className="rules">{lines.slice(from, i + 1).map((l, k) => <li key={k}>{inline(l.replace(POINT, ''))}</li>)}</ul>);
    } else if (NUMBER.test(lines[i])) out.push(<p key={i} className="reply-step"><b>{NUMBER.exec(lines[i])![1]}.</b><span>{inline(lines[i].replace(NUMBER, ''))}</span></p>);
    else if (HEAD.test(lines[i])) out.push(<h3 key={i}>{inline(lines[i].replace(HEAD, ''))}</h3>);
    else out.push(<p key={i}>{inline(lines[i])}</p>);
  }
  return <>{out}</>;
}

/** What Vidya wrote: paragraphs, points, steps, headings, formulas, programs. */
export function Reply({ text }: { text: string }) {
  return <div className="reply">{blocks(text).map((b, i) => ('program' in b ? <pre key={i} tabIndex={0}><code>{b.program}</code></pre> : <Words key={i} text={b.text} />))}</div>;
}
