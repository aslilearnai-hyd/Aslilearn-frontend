/** A line of a list without its bullet or number. Numbers inside the sentence stay ("a push of 5 N", "1.5 kg"). */
export const withoutListMark = (line: string): string => line.replace(/^\s*(?:[-*•]\s+|•|\d+[.)](?!\d)\s*)/, '');

/** A list that came as an array or as text. The text is cut into lines first and cleaned after that: cleaning joins lines. Only a list in one line is cut at ";". */
export function listLines(value: unknown, clean: (v: unknown) => string): string[] {
  if (Array.isArray(value)) return value.map(clean).filter(Boolean);
  const text = String(value ?? '').trim();
  return text.split(text.includes('\n') ? '\n' : ';').map((line) => clean(withoutListMark(line))).filter(Boolean);
}
