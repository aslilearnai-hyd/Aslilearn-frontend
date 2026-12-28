import type { ReactNode } from 'react';
import { format } from 'date-fns';
import { firstName, useUser } from '../data/session';
import './hero.css';

const partOfDay = (h: number) => (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');

/** The top of Home. Greeting on the left, what comes next on a white card, short ways below. `steps`: list items. */
export function Hero({ place, line, steps, children }: { place?: string; line?: string; steps: ReactNode; children: ReactNode }) {
  const now = new Date();
  return (
    <section className="hero on-dark">
      <div className="hello">
        <h1>{partOfDay(now.getHours())}, {firstName(useUser())}</h1>
        <p>{[format(now, 'EEEE, d MMMM'), place].filter(Boolean).join(', ')}</p>
        {line && <p>{line}</p>}
      </div>
      <div className="hero-next">{children}</div>
      <ul className="hero-steps">{steps}</ul>
    </section>
  );
}
