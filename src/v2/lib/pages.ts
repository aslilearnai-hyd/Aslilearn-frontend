/** Where a page of a book stands in the long strip of pages. */
export type Spot = { top: number; height: number };
/** Room above a page that was asked for. */
export const ABOVE = 8;
/**
 * The page a reader is on: the one asked for as long as it is all on the screen or at its top, else the one at the top of the screen, at the end of the book the last one.
 * One answer for Next, the number in the bar and the place to go on from.
 */
export function pageNow(pages: Spot[], from: number, room: number, asked = 0): number {
  const want = pages[asked - 1], line = from + ABOVE * 2;
  if (want && ((want.top >= from && want.top + want.height <= from + room) || Math.abs(want.top - ABOVE - from) < 2)) return asked;
  const last = pages[pages.length - 1];
  if (!last || last.top + last.height <= from + room + 2) return Math.max(1, pages.length);
  return pages.findIndex((p) => p.top + p.height > line) + 1;
}
/** The size at which a whole page is on the screen; never bigger than the full width (1). */
export const wholePage = (room: { width: number; height: number }, shape: number) => Math.min(1, Math.max(0.2, Math.floor(((room.height - ABOVE * 2) / (room.width * shape)) * 100) / 100));
