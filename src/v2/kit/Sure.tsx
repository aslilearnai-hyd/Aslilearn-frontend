import { useState, type ReactElement, type ReactNode } from 'react';
import { Button } from './basics';
import { Window } from './Overlay';

/** Asks once before something that is hard to take back. `run` closes the window when it calls `done`. */
export function Sure({ trigger, title, note, yes, busy, safe, run, children }: { trigger: ReactElement; title: string; note: string; yes: string; busy: boolean; /** Nothing is lost by it. */ safe?: boolean; run: (done: () => void) => void; children?: ReactNode }) {
  const [open, setOpen] = useState(false), shut = () => setOpen(false);
  return <Window open={open} onOpenChange={setOpen} title={title} note={note} trigger={trigger} footer={<><Button look="plain" onClick={shut}>Cancel</Button><Button look={safe ? 'main' : 'danger'} busy={busy} onClick={() => run(shut)}>{yes}</Button></>}>{children}</Window>;
}
