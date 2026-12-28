import type { ReactNode } from 'react';
import type { DrawingName } from './Thing';

const spark = (cx: number, cy: number) => <circle className="spark" cx={cx} cy={cy} r="5.5" fill="var(--spark)" stroke="var(--card)" strokeWidth="1.5" />;
const ORBIT = { cx: 90, cy: 70, rx: 64, ry: 23 };

/** Line drawings of the subjects, 180 x 140, in the colour of the card. */
const DRAWINGS: Record<DrawingName, ReactNode> = {
  atom: <>{[28, -28, 90].map((turn) => <ellipse key={turn} {...ORBIT} transform={`rotate(${turn} 90 70)`} opacity=".55" />)}<circle cx="90" cy="70" r="17" fill="currentColor" stroke="none" opacity=".82" /><g transform="rotate(-28 90 70)"><g className="orbit-x"><g className="orbit-y">{spark(90, 70)}</g></g></g></>,
  wave: <><path d="M12 70H168M12 24V116" opacity=".3" /><path d="M12 70q19-62 39 0t39 0t39 0t39 0" strokeWidth="3.5" /><path d="M12 70q19-34 39 0t39 0t39 0t39 0" opacity=".45" />{spark(109, 101)}</>,
  graph: <><path d="M12 14H168M12 46H168M12 78H168M12 110H168M44 4V130M90 4V130M136 4V130" strokeWidth="1" opacity=".22" /><path d="M14 118Q90-10 166 118" fill="currentColor" fillOpacity=".12" strokeWidth="3.5" /><path d="M96 72l30-15 30 15v32l-30 16-30-16z" fill="var(--card)" /><path d="M96 72l30 16 30-16M126 88v32" />{spark(90, 54)}</>,
  molecule: <><path d="M62 40l28-16 28 16v32l-28 16-28-16zM118 72l28 16M62 72l-28 16M90 24V6" strokeWidth="3" /><path d="M70 45v22M110 45v22" opacity=".5" /><circle cx="150" cy="91" r="12" fill="currentColor" fillOpacity=".2" /><circle cx="30" cy="91" r="12" fill="currentColor" fillOpacity=".2" /><path d="M20 122h140" opacity=".3" />{spark(90, 88)}</>,
  leaf: <g className="sway"><path d="M40 118C18 50 78 12 152 16c4 74-34 128-112 102z" fill="currentColor" fillOpacity=".12" strokeWidth="3" /><path d="M22 136C50 92 88 60 130 38M62 92V60M84 73V42M66 90h36M90 70h36" opacity=".6" />{spark(130, 38)}</g>,
  globe: <><circle cx="90" cy="70" r="56" fill="currentColor" fillOpacity=".1" strokeWidth="3" /><ellipse className="spin-globe" cx="90" cy="70" rx="24" ry="56" opacity=".55" /><path d="M34 70h112M42 42h96M42 98h96" opacity=".55" />{spark(112, 46)}</>,
  book: <><path d="M90 34C70 18 40 16 16 22v86c24-6 54-4 74 12 20-16 50-18 74-12V22c-24-6-54-4-74 12z" fill="currentColor" fillOpacity=".1" strokeWidth="3" /><path d="M90 34v86" /><path d="M32 44c14-2 28 0 42 6M32 64c14-2 28 0 42 6M106 50c14-6 28-8 42-6M106 70c14-6 28-8 42-6" opacity=".55" />{spark(148, 88)}</>,
  words: <><path d="M20 16h92a12 12 0 0 1 12 12v40a12 12 0 0 1-12 12H52L30 98V80H20A12 12 0 0 1 8 68V28a12 12 0 0 1 12-12z" fill="currentColor" fillOpacity=".1" strokeWidth="3" /><path d="M28 38h64M28 56h40" opacity=".6" /><path d="M136 58h24a12 12 0 0 1 12 12v28a12 12 0 0 1-12 12v16l-20-16h-32a12 12 0 0 1-12-12" />{spark(148, 84)}</>,
  code: <><rect x="14" y="14" width="152" height="96" rx="12" fill="currentColor" fillOpacity=".1" strokeWidth="3" /><path d="M14 36h152M66 130h48M90 110v20" opacity=".55" /><path d="M62 58L46 74l16 16M118 58l16 16-16 16M98 52L82 96" strokeWidth="3" />{spark(30, 25)}</>,
};
export const Drawing = ({ name }: { name: DrawingName }) => (
  <svg className="drawing" viewBox="0 0 180 140" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{DRAWINGS[name]}</svg>
);
