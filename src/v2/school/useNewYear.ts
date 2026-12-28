import { useState } from 'react';
import { read, write } from '../data/store';
import { useUser } from '../data/session';
import { progress, type Step } from './promote-rules';
import type { ClassRow } from './rules';

/** The last move to a new school year, kept on this device until somebody closes its list. So a move that stopped goes on where it was,
  and no class moves twice. */
export function useNewYear(classes: ClassRow[]) {
  const key = `asli:new-year:${useUser()._id}`, [steps, setSteps] = useState(() => read<Step[]>(key) ?? []);
  const keep = (next: Step[]) => { write(key, next); setSteps(next); };
  return { ...progress(steps, classes), start: keep, close: () => keep([]) };
}
