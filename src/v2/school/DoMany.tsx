import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { reload } from '../data/api';
import { Button, Meter } from '../kit/basics';
import { Window } from '../kit/Overlay';
import { each } from './each';
import '../shared/office.css';

/**
 * The same thing for many, one after the other, with a bar. Closing the window stops it after the one that runs.
 * `strict`: a step needs the one before, so it stops at the first fault and offers the rest again.
 * `ready` false: something is still to be chosen in `children`. `said`: the words when all went well.
 */
export function DoMany<T>({ title, note, yes, danger, side, items, name, work, strict, ready = true, refresh, said, close, onDone, children }: {
  title: string; note: string; yes: string; danger?: boolean; side?: boolean; items: T[]; name: (item: T) => string; work: (item: T) => Promise<unknown>;
  strict?: boolean; ready?: boolean; refresh: string[]; said: (done: number) => string; close: () => void; onDone?: (done: T[]) => void; children?: ReactNode;
}) {
  const [at, setAt] = useState<{ n: number; items: T[]; title: string }>(), [end, setEnd] = useState<Awaited<ReturnType<typeof each<T>>>>(),
    shut = useRef(false);
  const client = useQueryClient(), { toast } = useToast();
  useEffect(() => { shut.current = false; return () => { shut.current = true; }; }, []);
  const run = async (items: T[]) => {
    const step = (n: number) => setAt({ n, items, title }); // the list behind changes on the way: this stays what was asked for
    setEnd(undefined); step(0);
    const result = await each(items, work, { name, strict, step, stop: () => shut.current });
    await reload(client, refresh);
    if (result.done.length) onDone?.(result.done);
    if (!result.missed.length && !result.left.length) { toast({ title: said(result.done.length) }); close(); return; }
    if (shut.current) toast({ title: `Stopped after ${result.done.length} of ${items.length}`,
      description: result.missed.map((m) => `${m.name}: ${m.why}`).join(' ') });
    else setEnd(result);
  };
  const rest = end && strict ? at!.items.slice(end.done.length) : []; // the same step twice does no harm
  return (
    <Window open side={side} onOpenChange={close} title={at?.title ?? title} note={end || at !== undefined ? undefined : note}
      footer={end ? <><Button look={rest.length ? 'plain' : 'main'} onClick={close}>Close</Button>{rest.length > 0
        && <Button onClick={() => void run(rest)}>Try the rest again</Button>}</> : <>
      <Button look="plain" onClick={close}>{at === undefined ? 'Cancel' : 'Stop'}</Button>
      <Button look={danger ? 'danger' : 'main'} busy={at !== undefined} disabled={!ready || !items.length} onClick={() => void run(items)}>{yes}</Button></>}>
      {end ? (
        <div className="part" role="status">
          <p><b>{end.done.length} of {at!.items.length} done.</b>{end.left.length > 0 && ` It stopped there: ${end.left.length} were not tried.`}</p>
          {end.missed.length > 0 && <ul className="plain-list">{end.missed.map((m) => <li key={m.name}><b>{m.name}</b>: {m.why}</li>)}</ul>}
        </div>
      ) : at !== undefined ? (
        <div className="part" role="status"><p><b>{at.n} of {at.items.length}</b>. Keep this window open.</p><Meter value={(at.n / at.items.length) * 100}
          label={title} /></div>
      ) : children}
    </Window>
  );
}
