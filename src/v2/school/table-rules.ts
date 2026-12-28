export type FileLook<T> = { ready: T[]; wrong: { line: number; name: string; why: string }[] };
export type Line = { line: number; /** The cell of a column, '' without one. */ get: (key: string) => string;
  };

export const plain = (t: string) => t.toLowerCase().replace(/[^a-z0-9]/g, '');

/** The lines of a table whose first line names the columns. `names`: key -> its names, written as in `plain`. `needed`: keys and the word for them;
  'a b' is one of the two. A text: the file cannot be used. */
export function linesOf(table: string[][], names: Record<string, string[]>, needed: [string, string][], who: string): Line[] | string {
  const rows = table.map((cells, i) => ({ line: i + 1, cells: cells.map((c) => c.trim()) })).filter((r) => r.cells.some(Boolean)), [head, ...rest] = rows;
  const at = (key: string) => (head?.cells ?? []).findIndex((h) => names[key].includes(plain(h))),
    none = needed.filter(([k]) => k.split(' ').every((x) => at(x) < 0)).map(([, word]) => word);
  if (none.length) return `The first line must name the columns. Missing: ${none.join(', ')}.`;
  if (!rest.length) return `The file has no ${who}.`;
  return rest.map(({ line, cells }) => ({ line, get: (k) => cells[at(k)] ?? '' }));
}
