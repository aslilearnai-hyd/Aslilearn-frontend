import type { ReactNode } from 'react';
import { InlineMath } from 'react-katex';
import 'katex/dist/katex.min.css';

/** One drawn formula. Heavy: only MathText loads it, and only for a text that has one. */
export default function Formula({ math, plain }: { math: string; plain: ReactNode }) {
  return <InlineMath math={math} renderError={() => <>{plain}</>} />;
}
