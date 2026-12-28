import { useLayoutEffect, type RefObject } from 'react';

type Place = { x: number; y: number; width: number; at: number };
/** Where the mark of each bar stood last. Bars are built again on every page, so it lives here. */
const LAST = new Map<string, Place>();
const SOON_MS = 900;

/** The mark of the chosen item slides from the one before. `chosen`: finds the item that carries it as ::before. */
export function useSlide(bar: RefObject<HTMLElement>, name: string, chosen: string, here: string | undefined) {
  useLayoutEffect(() => {
    const item = bar.current?.querySelector<HTMLElement>(chosen), last = LAST.get(name);
    if (!item) return;
    const a = item.getBoundingClientRect(), b = bar.current!.getBoundingClientRect();
    const now = { x: a.x - b.x + bar.current!.scrollLeft, y: a.y - b.y + bar.current!.scrollTop, width: a.width, at: Infinity };
    LAST.set(name, now);
    const moved = last && (last.x !== now.x || last.y !== now.y), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (moved && !still && performance.now() - last.at < SOON_MS) {
      item.animate([{ translate: `${last.x - now.x}px ${last.y - now.y}px`, width: `${last.width}px` }, { translate: '0 0', width: `${now.width}px` }], { duration: 240, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', pseudoElement: '::before' });
    }
    return () => { now.at = performance.now(); };
  }, [bar, name, chosen, here]);
}
