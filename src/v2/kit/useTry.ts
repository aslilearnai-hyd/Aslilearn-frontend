import { useState } from 'react';
import { flushSync } from 'react-dom';
import { toFirstMistake } from '../lib/first-mistake';

/** Mistakes show only after the first try to send. `go` then stands on the first one, or runs. */
export function useTry() {
  const [tried, setTried] = useState(false);
  return { /** The mistake, once it may be seen. */ show: (t: string) => (tried ? t : ''),
    go: (run: () => void) => { flushSync(() => setTried(true)); if (!toFirstMistake(document.querySelector('.window[data-state="open"]'))) run(); } };
}
