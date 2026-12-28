/** A point of a list. "* 5 = 20" goes on with a sum. */
export const POINT = /^\s*(?:[•●-]\s+|\*\s+(?![\s\d=×÷/+]))/;

export type Mark = { text: string } | { code: string } | { slant: string };
/** `code` and *slanted* inside a line. */
export function marks(line: string): Mark[] {
  const out: Mark[] = [], find = /`([^`\n]+)`|(^|[\s("])\*([^\s*](?:[^*\n]*[^\s*])?)\*(?=$|[\s.,;:!?)"])/g; let last = 0;
  const words = (to: number) => { if (to > last) out.push({ text: line.slice(last, to) }); };
  for (let m = find.exec(line); m; m = find.exec(line)) { words(m.index + (m[2]?.length ?? 0)); out.push(m[1] ? { code: m[1] } : { slant: m[3] }); last = find.lastIndex; }
  words(line.length); return out;
}

/** A program between ``` keeps its lines; everything else is text. The last ``` may still be on its way. */
export function blocks(answer: string): ({ text: string } | { program: string })[] {
  return answer.split(/^[ \t]*```[^\n`]*(?:\n|$)/m).map((part, i) => (i % 2 ? { program: part.replace(/\n$/, '') } : { text: part })).filter((b) => 'program' in b || b.text);
}
