import type { ReactNode } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { IIT_TOOLS_LINKED_TO_BOOKS, type IitTrackSpec } from '@/lib/iit-track-specs';
import { buttonClass, Tiles } from '../kit/basics';
import { Pic, type PicName } from './Pic';
import { To } from './Site';
import { Window, type ScreenName } from './Window';

/** The buttons of the website. `gold` stands on a coloured ground. */
export const Go = ({ to, look = 'main', children }: { to: string; look?: 'main' | 'plain' | 'gold'; children: ReactNode }) => (
  <To href={to} className={look === 'gold' ? 'btn btn-main site-gold' : buttonClass(look)}>{children}</To>
);

export const Points = ({ of }: { of: string[] }) => (
  <ul className="site-points">{of.map((t) => <li key={t}><Check aria-hidden="true" />{t}</li>)}</ul>
);

/** The cube and the hills behind the first and the last part of a page. */
export const Scene = () => (
  <div className="site-scene" aria-hidden="true">
    <svg className="site-cube" viewBox="0 0 200 220"><path d="M100 0l100 55-100 55L0 55z" fill="var(--spark)" opacity=".34" />
      <path d="M0 55l100 55v110L0 165z" fill="var(--ok)" opacity=".34" /><path d="M200 55l-100 55v110l100-55z" fill="var(--ink)" opacity=".24" /></svg>
    <svg className="site-hills" viewBox="0 0 1440 320" preserveAspectRatio="none">
      <path d="M0 120C260 40 520 60 780 120s460 50 660-50v250H0z" fill="var(--site-hill-1)" />
      <path d="M0 210c300-70 560-50 820-10s440 30 620-30v150H0z" fill="var(--site-hill-2)" />
    </svg>
  </div>
);

/** The first part of every page but the home page. */
export const PageTop = ({ title, picture, children, acts }: { title: string; picture: ScreenName; children: ReactNode; acts?: ReactNode }) => (
  <section className="site-wide site-page-top"><Scene />
    <div><h1>{title}</h1><p>{children}</p>{acts && <div className="site-acts">{acts}</div>}</div>
    <Window name={picture} />
  </section>
);

export const Last = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="site-last"><Scene /><div className="site-wide"><h2>{title}</h2><div className="site-acts">{children}</div></div></section>
);

/** A wide card with a picture, a few words and buttons. */
export const Band = ({ picture, title, text, children }: { picture: PicName; title: string; text: string; children: ReactNode }) => (
  <section className="site-band"><Pic name={picture} big /><div><h2>{title}</h2><p>{text}</p></div><div className="site-acts">{children}</div></section>
);

export const Faqs = ({ of }: { of: string[][] }) => (
  <div className="site-faqs">{of.map(([q, a], i) => (
    <details key={q} className="card" open={i === 0}><summary>{q}<ChevronDown aria-hidden="true" /></summary><p className="soft">{a}</p></details>))}</div>
);

export const Road = ({ steps }: { steps: [PicName, string, string][] }) => (
  <ol className="site-road" data-steps={steps.length}>{steps.map(([picture, title, text], i) => (
    <li key={title}><span className="site-pin" aria-hidden="true">{i + 1}</span>
      <div><Pic name={picture} big /><h3>{title}</h3><p className="soft">{text}</p></div></li>))}</ol>
);

const LETTER = { ALPHA: 'α', BETA: 'β', GAMMA: 'γ' };
export const Cover = ({ of }: { of: IitTrackSpec }) => (
  <span className={`site-cover site-cover-${of.code.toLowerCase()}`} aria-hidden="true"><b>{LETTER[of.code]}</b>{of.name}<small>{of.classes}</small></span>
);

const TOOL: PicName[] = ['chat', 'bolt', 'exam', 'note'];
export const BookTools = () => (
  <Tiles as="ul" className="site-tools">{IIT_TOOLS_LINKED_TO_BOOKS.map((t, i) => (
    <li key={t.title}><Pic name={TOOL[i]} /><div><h3>{t.title}</h3><p className="soft">{t.body}</p></div></li>))}</Tiles>
);

/** A plan with its price. */
export const PlanCard = ({ picture, title, chip, note, price, per, points, children }: {
  picture: PicName; title: string; chip?: ReactNode; note: string; price: string; per: string; points: string[]; children?: ReactNode;
}) => (
  <li className="card"><Pic name={picture} big /><h3>{title} {chip}</h3><p className="soft">{note}</p>
    <p className="site-price"><b>{price}</b> {per}</p><Points of={points} />{children}</li>
);
