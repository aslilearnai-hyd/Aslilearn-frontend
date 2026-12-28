/** Shown of the next card in a line that slides, so you see that there is more. */
export const PEEK = 0.15;
/** How many of them stand side by side in `width`. */
export const fitting = (width: number, least: number, gap: number) => Math.max(1, Math.floor((width + gap) / (least + gap)));
export const fittingWithPeek = (width: number, least: number, gap: number) => Math.max(1, Math.floor((width - PEEK * least) / (least + gap)));

/** For lists: as many columns as fit, or a few less when that leaves less room open in the last line (5 with room for 4: 3 and 2). Never one wide strip. */
export function listColumns(n: number, fit: number): number {
  const most = Math.min(n, fit), open = (c: number) => (c - (n % c)) % c;
  let best = Math.max(1, most);
  for (let c = most - 1; c >= Math.max(2, Math.ceil((fit * 2) / 3)); c--) if (open(c) < open(best)) best = c;
  return best;
}
/**
 * Columns for `n` cards when `fit` of them fit side by side: the most that still fills every line.
 * 0 = only one long line does that (5 cards, 4 fit).
 */
export function evenColumns(n: number, fit: number): number {
  for (let c = Math.min(n, fit); c > 1; c--) if (n % c === 0) return c;
  return n > 1 ? 0 : 1;
}
