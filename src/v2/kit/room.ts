import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';

/** Width of a part in rem. For parts that change their form with the room they have: the menu and the letter size count too, not only the window. */
export function useWidth<T extends HTMLElement>(): [RefObject<T>, number] {
  const box = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = box.current!;
    const measure = () => setWidth(el.clientWidth / parseFloat(getComputedStyle(document.documentElement).fontSize));
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  return [box, width];
}

let acted = false;
for (const kind of ['pointerdown', 'keydown']) window.addEventListener(kind, () => { acted = true; }, { once: true, capture: true });

/**
 * The pressed thing has left the screen, so nothing has the focus: the heading takes it. Keyboard and screen reader go on from there.
 * A page heading does this when it comes (no `swap`), a card heading only when `swap`, what the card shows, changes.
 */
export function useFocusWhenLost<T extends HTMLElement>(kind: 'page' | 'card', swap?: string): RefObject<T> {
  const heading = useRef<T>(null), last = useRef(swap);
  useEffect(() => {
    if (kind === 'card' && last.current === swap) return;
    last.current = swap;
    const now = document.activeElement; // Safari gives it to a box around the pressed link
    if (acted && now?.contains(heading.current)) heading.current?.focus({ preventScroll: true });
  }, [kind, swap]);
  return heading;
}
