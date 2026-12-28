import { Children, forwardRef, useEffect, useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef, type CSSProperties, type ReactNode } from 'react';
import { ChevronRight, LoaderCircle, type LucideIcon } from 'lucide-react';
import { Link } from 'wouter';
import type { Tone } from '../lib/dates';
import { useFocusWhenLost } from './room';
import { evenColumns, fitting, fittingWithPeek, listColumns, PEEK } from '../lib/grid';
import { useSlide } from './slide';
import { Thing, type ThingName } from './Thing';

type Look = 'main' | 'plain' | 'danger' | 'quiet';

/** For links that look like buttons: <Link className={buttonClass('main')}>. */
export const buttonClass = (look: Look = 'main', small = false) => `btn btn-${look}${small ? ' btn-small' : ''}`;

type ButtonProps = ComponentPropsWithoutRef<'button'> & { look?: Look; small?: boolean; icon?: LucideIcon; busy?: boolean };

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ look = 'main', small, icon: Icon, busy, children, className = '', ...rest }, ref) {
  const Shown = busy ? LoaderCircle : Icon;
  // busy is not `disabled`: a disabled button loses the keyboard focus
  const waiting = busy ? ({ type: 'button', onClick: undefined, 'aria-disabled': true, 'aria-busy': true } as const) : {};
  return (
    <button type="button" {...rest} {...waiting} ref={ref} className={`${buttonClass(look, small)} ${className}`}>
      {Shown && <Shown className={busy ? 'spin' : ''} aria-hidden="true" />}
      {children}
    </button>
  );
});

type IconButtonProps = ComponentPropsWithoutRef<'button'> & { icon: LucideIcon; label: string };

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton({ icon: Icon, label, className = '', ...rest }, ref) {
  return (
    <button type="button" {...rest} ref={ref} className={`icon-btn ${className}`} aria-label={label} title={label}>
      <Icon aria-hidden="true" />
    </button>
  );
});

export const Chip = ({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) => <span className={`chip tone-${tone}`}>{children}</span>;

/** Initials in a colour that stays the same for the same name. Not the status colours: red means "needs help". */
export function Avatar({ name, photo }: { name: string; photo?: string }) {
  if (photo) return <img className="avatar" src={photo} alt="" />;
  const words = name.trim().split(/\s+/);
  const initials = (words[0]?.[0] ?? '') + (words.length > 1 ? words[words.length - 1][0] : '');
  const tint = ([...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 4) + 1;
  return <span className={`avatar tint-${tint}`} aria-hidden="true">{initials.toUpperCase()}</span>;
}

export const Card = ({ className = '', ...rest }: ComponentPropsWithoutRef<'section'>) => <section {...rest} className={`card ${className}`} />;

/** `swap`: what the card shows now. When that changes and the pressed button is gone, the heading takes the focus. */
export const Head = ({ title, note, swap, id, children }: { title: string; note?: string; swap?: string; id?: string; children?: ReactNode }) => (
  <div className="head">
    <div><h2 ref={useFocusWhenLost('card', swap)} id={id} tabIndex={-1}>{title}</h2>{note && <p className="soft">{note}</p>}</div>
    {children}
  </div>
);

export function Meter({ value, label, tone = 'info' }: { value: number; label: string; tone?: Tone }) {
  const shown = Math.min(100, Math.max(0, value));
  return (
    <div className={`meter tone-${tone}`} role="progressbar" aria-label={label} aria-valuenow={Math.round(shown)} aria-valuemin={0} aria-valuemax={100}>
      <span style={{ width: `${shown}%` }} />
    </div>
  );
}

export type Stat = { value: string; title: string; note: string; picture: ThingName };
export const Stats = ({ items }: { items: Stat[] }) => (
  <Tiles className="stats">
    {items.map((s) => (
      <div key={s.title + s.note} className="card">
        <Thing name={s.picture} />
        <div><p className="big">{s.value}</p><p className="soft"><b>{s.title}</b><br />{s.note}</p></div>
      </div>
    ))}
  </Tiles>
);

/**
 * Things side by side in full lines, so no line ends with a hole or one giant card. Each is at least `--least` wide (kit.css).
 * When no even split fits, `slide` puts them in one line that slides sideways; without it they stand one below the other. `list`: a list may end with an open place.
 */
export function Tiles({ as, slide, list, className = '', children }: { as?: 'ul' | 'ol'; slide?: boolean; list?: boolean; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const n = Children.toArray(children).length;
  const [columns, setColumns] = useState(1);
  const [shown, setShown] = useState(1);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => {
      const s = getComputedStyle(el), px = (v: string) => parseFloat(v) || 0, gap = px(s.columnGap);
      const least = px(s.getPropertyValue('--least')) * px(getComputedStyle(document.documentElement).fontSize);
      const width = el.clientWidth - px(s.paddingLeft) - px(s.paddingRight);
      setColumns((list ? listColumns : evenColumns)(n, fitting(width, least, gap)));
      setShown(fittingWithPeek(width, least, gap));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [n, list]);
  const Tag = (as ?? 'div') as 'div', sliding = !columns && slide;
  return <Tag ref={box} className={`tiles ${sliding ? 'tiles-slide' : ''} ${className}`} style={{ '--columns': columns || 1, '--shown': shown + PEEK, '--gaps': shown } as CSSProperties}>{children}</Tag>;
}
/** Rows as boxes, side by side where there is room. A long list starts with the first `first`. */
export function Boxes({ children, first = 8 }: { children: ReactNode; first?: number }) {
  const [all, setAll] = useState(false);
  const rows = Children.toArray(children);
  return (
    <>
      <Tiles as="ul" list className="boxes">{all ? rows : rows.slice(0, first)}</Tiles>
      {rows.length > first && <div className="card-actions"><Button look="plain" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${rows.length}`}</Button></div>}
    </>
  );
}

/** Parts of one page. Links, so Back works and a tab can be sent to somebody. */
export function Tabs({ label, items }: { label: string; items: { href: string; text: string; here: boolean }[] }) {
  const bar = useRef<HTMLElement>(null);
  const here = items.find((t) => t.here)?.href;
  useSlide(bar, items.map((t) => t.href).join(), '[aria-current]', here);
  useEffect(() => { // on a phone the bar slides: the chosen one stands in the middle
    const el = bar.current!, now = el.querySelector<HTMLElement>('[aria-current]');
    if (now) el.scrollTo({ left: now.offsetLeft - (el.clientWidth - now.offsetWidth) / 2 });
  }, [here]);
  return (
    <nav ref={bar} className="tabs" aria-label={label}>
      {items.map((t) => <Link key={t.href} href={t.href} aria-current={t.here ? 'page' : undefined}>{t.text}</Link>)}
    </nav>
  );
}

/** One line of a list: picture or icon, title, note, and what you can do. With `href` the whole line opens it. `action`: a small button at the end of such a line. */
export const Row = ({ lead, title, note, href, action, children }: { lead?: ReactNode; title: ReactNode; note?: ReactNode; href?: string; action?: ReactNode; children?: ReactNode }) => (
  <li className={href ? 'row row-opens' : 'row'}>
    {lead}
    <div className="row-text"><h3>{href ? <Link href={href}>{title}</Link> : title}</h3>{note && <p className="soft">{note}</p>}</div>
    {children && <div className="row-end">{children}</div>}
    {action ? <div className="row-action">{action}</div> : href && <ChevronRight className="row-arrow" aria-hidden="true" />}
  </li>
);
