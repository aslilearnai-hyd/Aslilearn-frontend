import type { Pupil, Sheet } from '../shared/papers.ts';

const words = (name: string) => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** Sheets without a student whose name fits exactly one student of the school, and no other sheet has the name. Two people of one name: a person must look. */
export function sameName(rows: Sheet[], pupils: Pupil[]): { rowId: string; userId: string }[] {
  const taken = new Set(rows.map((r) => r.userId));
  return rows.filter((r) => !r.userId && words(r.candidateName)).flatMap((r) => {
    const fit = pupils.filter((p) => words(p.fullName) === words(r.candidateName)), twins = rows.filter((x) => words(x.candidateName) === words(r.candidateName));
    return fit.length === 1 && twins.length === 1 && !taken.has(fit[0]._id) ? [{ rowId: r._id, userId: fit[0]._id }] : [];
  });
}
const FOUR = ['MATHS', 'PHYSICS', 'CHEMISTRY', 'BIOLOGY'];
export const EXAMPLE = [
  ['CANDIDATE ID', 'CANDIDATE NAME', 'FATHER', 'GROUP', 'OTHER', 'TEST NO', 'TEST', ...FOUR.flatMap((s) => ['R', 'W', 'L', 'MK'].map((x) => `${s} ${x}`)), 'TOT Q', 'ATT Q', 'R', 'W', 'L', 'R%', 'W%', 'TOTAL', 'PERCENTAGE', 'TEST RANK', 'FINAL RANK', 'GROUP RANK'],
  ['80001', 'ASHA RAO', 'RAVI RAO', 'MPC', '', '1', 'Weekly test 28-07-2026', 14, 3, 3, 53, 9, 6, 5, 30, 6, 8, 6, 16, 0, 0, 0, 0, 60, 46, 29, 17, 14, 48.3, 28.3, 99, 41.3, 12, 12, 5],
];
