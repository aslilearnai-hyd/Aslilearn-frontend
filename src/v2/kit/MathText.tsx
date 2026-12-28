import { Fragment, useEffect, useState } from 'react';
import { formatClassroomScienceText } from '@/lib/exam-text-normalize';
import { keepWordsSpacedInMath, latexToReadable, prepareForKatex, splitMathSegments } from '@/lib/math-segments';

let Formula: typeof import('./Formula').default | undefined, coming: Promise<void> | undefined;
/** Not React's lazy(): without internet that would take the whole page away, in the middle of an exam. Here the formula stays readable text. */
const load = () => (coming ??= import('./Formula').then((m) => { Formula = m.default; }, () => { coming = undefined; }));

function Sum({ value }: { value: string }) {
  const [, setReady] = useState(Boolean(Formula)), plain = latexToReadable(value);
  useEffect(() => { let here = true; void load().then(() => { if (here) setReady(Boolean(Formula)); }); return () => { here = false; }; }, []);
  return Formula ? <Formula math={`\\displaystyle ${keepWordsSpacedInMath(prepareForKatex(value))}`} plain={plain} /> : <>{plain}</>;
}

/** Text of a question or an answer, with its sums and formulas drawn. Displaystyle: the numbers of a fraction stay as large as the text. */
export function MathText({ text, subject }: { text: string; subject?: string }) {
  return <span className="math-text">{splitMathSegments(formatClassroomScienceText(text, subject)).map((part, i) => (part.math ? <Sum key={i} value={part.value} /> : <Fragment key={i}>{part.value}</Fragment>))}</span>;
}
