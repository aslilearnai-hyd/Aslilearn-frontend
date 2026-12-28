import type { ReactNode } from 'react';
import { Pic, type PicName } from './Pic';

/** Small drawings of a screen, 240 x 136, in the colours of the app. Decoration. */
const line = (x: number, y: number, w: number, fill = 'var(--line-strong)') => <rect x={x} y={y} width={w} height="5" rx="2.5" fill={fill} />;
const box = (x: number, y: number, w: number, h: number, fill = 'var(--card)') => <rect x={x} y={y} width={w} height={h} rx="7" fill={fill}
  stroke="var(--line)" />;
const ring = (cx: number, cy: number, part: number) => <g fill="none" strokeWidth="7"><circle cx={cx} cy={cy} r="23" stroke="var(--track)" />
  <circle cx={cx} cy={cy} r="23" stroke="var(--main)" strokeDasharray={`${part * 1.445} 145`} strokeLinecap="round" transform={`rotate(-90 ${cx} ${cy})`} />
  </g>;
const bars = [28, 42, 56, 70].map((h, i) => <rect key={h} x={28 + i * 28} y={118 - h} width="19" height={h} rx="4" fill="var(--main)"
  opacity={0.55 + i * 0.15} />);

const SCREENS = {
  path: <><path d="M20 112l38-22 40 7 38-32 40 7 42-30v70z" fill="var(--soft)" />
    <path d="M20 112l38-22 40 7 38-32 40 7 42-30" fill="none" stroke="var(--main)" strokeWidth="3.5" strokeLinejoin="round" />
    <circle cx="218" cy="42" r="5" fill="var(--spark)" /></>,
  test: <>{box(20, 40, 104, 78)}{line(32, 56, 76)}{line(32, 74, 58)}{line(32, 92, 68)}<circle cx="176" cy="79" r="30" fill="var(--ok-wash)" stroke="var(--ok)"
    strokeWidth="2" strokeDasharray="5 4" />
    <path d="M164 79l9 9 16-18" fill="none" stroke="var(--ok)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" /></>,
  video: <>{box(20, 38, 200, 82, 'var(--soft)')}<circle cx="120" cy="74" r="19" fill="var(--main)" /><path d="M114 64l16 10-16 10z" fill="var(--card)" />
    {line(34, 106, 172)}{line(34, 106, 92, 'var(--main)')}</>,
  chart: <>{bars}{ring(182, 82, 72)}</>,
  talk: <>{box(20, 40, 200, 34)}<path d="M32 57l5 5 9-10" fill="none" stroke="var(--ok)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    {line(54, 54, 92, 'var(--ink)')}{box(20, 84, 200, 34)}{line(32, 98, 118)}</>,
  gate: <>{box(20, 40, 92, 78)}{line(32, 56, 34, 'var(--main)')}{line(32, 70, 66)}{box(122, 40, 98, 34, 'var(--violet-wash)')}
    {box(122, 84, 98, 34, 'var(--teal-wash)')}</>,
  lab: <><g fill="none" stroke="var(--main)" strokeWidth="2.5">{[0, 60, 120].map((r) => (
    <ellipse key={r} cx="68" cy="79" rx="40" ry="14" transform={`rotate(${r} 68 79)`} />))}</g><circle cx="68" cy="79" r="6" fill="var(--spark)" />
    {line(130, 60, 78, 'var(--main)')}{line(130, 78, 60)}{line(130, 96, 70, 'var(--ok)')}</>,
  town: <><path d="M46 86l74-32 74 26-74 30zM120 54v56" fill="none" stroke="var(--main)" strokeWidth="1.5" opacity=".6" />
    {([[46, 86, 'var(--main)'], [120, 54, 'var(--ok)'], [194, 80, 'var(--spark)'], [120, 110, 'var(--site-dot)']] as const).map(([x, y, c]) => (
      <g key={c}><circle cx={x} cy={y} r="11" fill="var(--card)" stroke={c} strokeWidth="2.5" /><circle cx={x} cy={y} r="4.5" fill={c} /></g>))}</>,
  people: <>{['var(--main)', 'var(--ok)', 'var(--spark)', 'var(--site-dot)'].map((c, i) => (
    <g key={c}><circle cx={48 + i * 48} cy="70" r="15" fill="var(--card)" stroke={c} strokeWidth="2.5" /><circle cx={48 + i * 48} cy="70" r="6" fill={c} />
      {line(34 + i * 48, 98, 28)}</g>))}</>,
  books: <>{box(20, 40, 60, 78, 'var(--violet-wash)')}{line(30, 54, 38, 'var(--main)')}{line(30, 68, 28)}{box(90, 40, 130, 34)}
    {line(102, 50, 84, 'var(--ink)')}{line(102, 61, 58, 'var(--ok)')}
    {box(90, 84, 130, 34)}{line(102, 94, 64, 'var(--ink)')}{line(102, 105, 92, 'var(--main)')}</>,
  student: <>{ring(58, 80, 84)}
    <text x="58" y="85" textAnchor="middle" fontSize="13" fontWeight="800" fill="var(--ink)">84%</text>
    {['var(--main)', 'var(--ok)', 'var(--spark)'].map((c, i) => <g key={c}>
    <rect x="104" y={46 + i * 26} width="114" height="13" rx="6.5" fill="var(--track)" />
    <rect x="104" y={46 + i * 26} width={92 - i * 18} height="13" rx="6.5" fill={c} opacity=".6" /></g>)}</>,
  teacher: <>{box(20, 40, 128, 78)}<path d="M32 104l28-40 28 40z" fill="var(--soft)" stroke="var(--main)" strokeWidth="2.5" strokeLinejoin="round" />
    {line(102, 66, 34, 'var(--spark)')}{line(102, 80, 34, 'var(--spark)')}
    {line(102, 94, 24, 'var(--spark)')}{box(158, 40, 62, 34, 'var(--ok-wash)')}{box(158, 84, 62, 34)}</>,
} satisfies Record<string, ReactNode>;
export type ScreenName = keyof typeof SCREENS;

export const Window = ({ name }: { name: ScreenName }) => (
  <div className="site-window" aria-hidden="true"><svg viewBox="0 0 240 136">
    <rect x=".5" y=".5" width="239" height="135" rx="14" fill="var(--card)" stroke="var(--line-strong)" />
    {['var(--tint-4-text)', 'var(--spark)', 'var(--ok)'].map((c, i) => <circle key={c} cx={20 + i * 13} cy="18" r="3.5" fill={c}
      opacity=".75" />)}{line(186, 16, 34, 'var(--tint-2)')}
    {SCREENS[name]}
  </svg></div>
);

/** A portal as a window: its menu, a greeting and three tiles. */
export const PortalWindow = ({ title, picture, menu, tiles }: { title: string; picture: ScreenName; menu: PicName[]; tiles: [PicName, string, number][] }) => (
  <div className="site-portal" aria-hidden="true">
    <p className="site-portal-bar"><i /><i /><i /></p>
    <div className="site-portal-menu">{menu.map((m) => <Pic key={m} name={m} />)}</div>
    <div className="site-portal-top"><b>{title}</b><Window name={picture} /></div>
    <div className="site-portal-tiles">{tiles.map(([pic, text, width]) => (
      <div key={text}><Pic name={pic} /><b>{text}</b><span className="meter tone-ok"><span style={{ width: `${width}%` }} /></span></div>))}</div>
  </div>
);
