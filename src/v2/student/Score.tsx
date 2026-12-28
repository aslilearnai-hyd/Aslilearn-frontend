import type { CSSProperties, ReactNode } from 'react';
import './exams.css';

/** The dark band on top of every result: share of right answers as a ring, the words beside it, and what to do next. */
export const Score = ({ percent, title, children, action }: { percent: number; title: string; children: ReactNode; action?: ReactNode }) => (
  <section className="score">
    <div className="score-ring" style={{ '--share': `${percent}%` } as CSSProperties} role="img" aria-label={`${Math.round(percent)}% right`}><b>{Math.round(percent)}%</b></div>
    <div><h2>{title}</h2>{children}</div>
    {action}
  </section>
);
