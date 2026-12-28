import type { ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from './basics';
import { Thing, type ThingName } from './Thing';

/** Nothing here yet: say why, and what to do next. */
export const Empty = ({ picture, title, text, children }: { picture?: ThingName; title: string; text: string; children?: ReactNode }) => (
  <div className="state">
    {picture && <Thing name={picture} big />}
    <h3>{title}</h3>
    <p className="soft">{text}</p>
    {children}
  </div>
);

/** Grey shapes in the size of the real content, so the page does not jump. */
export const Loading = ({ rows = 3, label }: { rows?: number; label: string }) => (
  <div className="loading" role="status">
    <span className="only-readers">{label}</span>
    {Array.from({ length: rows }, (_, i) => <div key={i} aria-hidden="true"><i /><span><b /><b /></span></div>)}
  </div>
);

export const Failed = ({ what, onRetry }: { what: string; onRetry: () => void }) => (
  <div className="state" role="alert">
    <Thing name="cloud" big />
    <h3>{what} did not load</h3>
    <p className="soft">Check your internet connection, then try again. Your work is safe.</p>
    <Button look="plain" icon={RefreshCw} onClick={onRetry}>Try again</Button>
  </div>
);
