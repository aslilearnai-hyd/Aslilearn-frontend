import { Fragment } from 'react';
import { InlineMath } from 'react-katex';
import 'katex/dist/katex.min.css';
import { formatClassroomScienceText } from '@/lib/exam-text-normalize';
import { keepWordsSpacedInMath, latexToReadable, prepareForKatex, splitMathSegments } from '@/lib/math-segments';

type Props = { text: string; className?: string };

export default function ExamMathText({ text, className }: Props) {
  // V2/six-section records frequently contain classroom ASCII such as
  // `sqrt(144)` and `x^2` outside LaTeX delimiters.  The legacy exam viewer
  // already normalises that text, but this shared renderer previously did not,
  // so the same saved question rendered differently depending on its viewer.
  const displayText = formatClassroomScienceText(text);
  const parts = splitMathSegments(displayText);
  return (
    <span className={className} data-no-title-case>
      {parts.map((part, index) => {
        if (!part.math) return <Fragment key={index}>{part.value}</Fragment>;
        return <InlineMath key={index} math={keepWordsSpacedInMath(prepareForKatex(part.value))} renderError={() => <>{latexToReadable(part.value)}</>} />;
      })}
    </span>
  );
}
