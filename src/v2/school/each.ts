import { isUnclear } from '../data/trouble.ts';

export type Miss = { name: string; why: string };
/** The work is done, but something of it was not. The words say what. */
export type Half = { but: string };

/**
 * One after the other, because the server has no safe way for many at once. What the server refuses is noted and the next one follows.
 * When no answer comes, or `strict`, it stops there. `stop`: the window was closed.
 */
export async function each<T>(items: T[], work: (item: T) => Promise<Half | unknown>, o: {
  name: (item: T) => string; step?: (done: number) => void; stop?: () => boolean; strict?: boolean;
}): Promise<{ done: T[]; missed: Miss[]; left: T[] }> {
  const done: T[] = [], missed: Miss[] = [];
  for (const [i, item] of items.entries()) {
    if (o.stop?.()) return { done, missed, left: items.slice(i) };
    try { const but = (await work(item) as Half | undefined)?.but; done.push(item); if (but) missed.push({ name: o.name(item), why: but }); } catch (e) {
      const { status, message = '' } = e as { status?: number; message?: string }, lost = isUnclear(e);
      missed.push({ name: o.name(item), why: lost ? 'No answer came. It may still have worked: look in the list.' : message });
      if (o.strict || lost || status === 401) return { done, missed, left: items.slice(i + 1) };
    }
    o.step?.(i + 1);
  }
  return { done, missed, left: [] };
}
