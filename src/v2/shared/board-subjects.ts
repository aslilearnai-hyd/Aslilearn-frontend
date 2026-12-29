import { normalizeSubjectDisplayKey as key } from '../../lib/subject-names.ts';

/** A group of subjects as the server offers it for a board. The pages keep no list of their own. */
export type SubjectGroup = { title: string; subjects: { value: string; name: string }[] };
export const boardSubjects = (board: string, classes: string[] = [], allBoards = false) =>
  `/api/public/board-subjects?${new URLSearchParams({ board, classes: classes.join(','), allBoards: String(allBoards) })}`;
/** The names, each once. */
export const namesOf = (groups: SubjectGroup[] = []) => [...new Set(groups.flatMap((g) => g.subjects.map((s) => s.name)))];
/** What is saved here first, under its own spelling, then what the board has and is not here yet. */
export const withSaved = (saved: string[], groups: SubjectGroup[] = []) => [...saved, ...namesOf(groups).filter((n) => !saved.some((s) => key(s) === key(n)))];
