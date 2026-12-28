import { isFinished, type ClassRow } from './rules.ts';
import { byText } from '../shared/people.ts';

type Name = { classNumber: string; section?: string };
export type Step = { id: string; from: Name; to: { classNumber: string; section: string } };
const LAST = 12, key = (c: Name) => `${c.classNumber}|${c.section ?? ''}`.toUpperCase();
/** Classes that can move up: a number from 1 to 12, and a section, because the server saves none without. */
export const canMove = (c: ClassRow) => /^([1-9]|1[0-2])$/.test(c.classNumber) && Boolean(c.section);

/** A section of at most three signs that is still free: 26A, or 26 with the next free letter. */
function yearSection(section: string, year: number, taken: Set<string>) {
  const yy = String(year % 100).padStart(2, '0');
  const free = [`${yy}${section}`, yy, ...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l) => yy + l)].find((s) => s.length <= 3
    && !taken.has(key({ classNumber: 'Finished', section: s })));
  return free ?? yy;
}

/**
 * All classes keep their students and move up by one, the highest first, so that no two have one name on the way.
 * After class 12 a class is called "Finished". One of an earlier year in the way gets that year as its section (`year`: this year).
 * `stay`: the class above is there and does not move.
 */
export function promotion(classes: ClassRow[], chosen: string[], year: number): { steps: Step[]; stay: { cls: ClassRow; above: ClassRow }[] } {
  const at = new Map(classes.map((c) => [key(c), c])), taken = new Set(at.keys()), going = new Set<string>(), old: Step[] = [], steps: Step[] = [],
    stay: { cls: ClassRow; above: ClassRow }[] = [];
  const order = classes.filter((c) => chosen.includes(c.id) && canMove(c)).sort((a, b) => Number(b.classNumber) - Number(a.classNumber)
    || byText(a.section ?? '', b.section ?? ''));
  for (const cls of order) {
    const section = cls.section!.toUpperCase(), to = { classNumber: Number(cls.classNumber) < LAST ? String(Number(cls.classNumber) + 1) : 'Finished',
      section }, above = at.get(key(to));
    if (above && isFinished(above)) {
      const name = { classNumber: 'Finished', section: yearSection(section, year - 1, taken) };
      taken.add(key(name)); old.push({ id: above.id, from: above, to: name });
    } else if (above && !going.has(above.id)) { stay.push({ cls, above }); continue; }
    going.add(cls.id); steps.push({ id: cls.id, from: cls, to });
  }
  return { steps: [...old, ...steps], stay };
}

/** How far a new school year has come, read from the classes themselves. A class that was deleted since has nothing to do any more. */
export function progress(steps: Step[], classes: ClassRow[]) {
  const now = new Map(classes.map((c) => [c.id, key(c)])), here = steps.filter((s) => now.has(s.id));
  return { rest: here.filter((s) => now.get(s.id) !== key(s.to)), moved: here.filter((s) => now.get(s.id) === key(s.to)) };
}
