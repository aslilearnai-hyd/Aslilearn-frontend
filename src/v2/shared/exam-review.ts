import { isExamOf } from './exam.ts';
import { chosen, rightOnes, same, type Answer, type Kind, type Question, type Status } from './question.ts';

/** One question in the paper of one student. */
export type Reply = { index: number; status: 'correct' | 'wrong' | 'not_answered'; selectedAnswer: unknown; timeTaken?: number };
export type Report = {
  studentId: string; name: string; attempted: boolean; percentage: number | null; score: number | null; totalMarks: number | null;
  correctAnswers: number; wrongAnswers: number; unattempted: number; totalQuestions: number; completedAt: string | null; timeTaken?: number | null;
  questionBreakdown: Reply[];
};
/** A question as the numbers of the server name it. The picture, the columns and the text before it do not come along. */
export type Stat = {
  questionNumber: number; index: number; questionId: string; questionText: string; assertionText: string; reasonText: string;
  subject: string; chapter: string; questionType: string; options: string[]; correctAnswer: unknown;
};
export type Analytics = { examTitle: string; totalStudents: number; questions: Stat[]; studentReports: Report[] };

/** A finished question of one paper. `time` 0: not measured. */
export type SolvedLine = { n: number; q: Question; yours: Answer | undefined; status: Status; time: number; chapter: string };
/** An answer that was chosen, and who chose it. */
export type Chosen = { text: string; right: boolean; names: string[] };
/** A question and how a class did in it. Who never sat the paper is in none of the lists. */
export type Told = { n: number; q: Question; right: string[]; wrong: string[]; left: string[]; picks: Chosen[] };

const STATUS: Record<Reply['status'], Status> = { correct: 'right', wrong: 'wrong', not_answered: 'left' };
export const asQuestion = (s: Stat): Question => ({
  _id: s.questionId, questionText: s.questionText, assertionText: s.assertionText, reasonText: s.reasonText, subject: s.subject, chapter: s.chapter,
  questionType: s.questionType as Kind, options: s.options, correctAnswer: s.correctAnswer, marks: 0,
});

/** `given`: one line for each student who sat it. */
export function tell(n: number, q: Question, given: { name: string; status: Status; answer: unknown }[]): Told {
  const who = (status: Status) => given.filter((g) => g.status === status).map((g) => g.name), right = rightOnes(q);
  let picks: Chosen[] = (q.options ?? []).map((o, i) => ({
    text: typeof o === 'string' ? o : o.text ?? '', right: right.includes(i), names: given.filter((g) => chosen(q, g.answer).includes(i)).map((g) => g.name),
  }));
  if (!picks.length) { // a number or words: equal answers stand together
    const groups = new Map<string, Chosen>();
    for (const g of given.filter((x) => x.status !== 'left')) {
      const key = same(g.answer), pick = groups.get(key) ?? { text: String(g.answer), right: g.status === 'right', names: [] };
      groups.set(key, { ...pick, names: [...pick.names, g.name] });
    }
    picks = [...groups.values()].sort((a, b) => b.names.length - a.names.length);
  }
  return { n, q, right: who('right'), wrong: who('wrong'), left: who('left'), picks };
}

/** A student as the school has them now. `cls`: the class they are in. */
export type Here = { _id: string; isActive?: boolean; cls?: { id: string; classNumber: string } | null };
/** Whose results count. The server sends everybody it knows: students of other classes, removed ones and those who cannot sign in.
 * Counted is who is still here and wrote it, or should have. `only`: the id of one class. */
export function counted(exam: Parameters<typeof isExamOf>[0], people: Here[], only?: string) {
  const here = new Map(people.map((p) => [p._id, p]));
  return (r: Pick<Report, 'studentId' | 'attempted'>) => {
    const p = here.get(r.studentId);
    return Boolean(p && (!only || p.cls?.id === only) && (r.attempted || (p.isActive !== false && p.cls && isExamOf(exam, p.cls))));
  };
}

export function review({ questions, studentReports }: Pick<Analytics, 'questions' | 'studentReports'>): { sat: Report[]; absent: Report[]; questions: Told[] } {
  const sat = studentReports.filter((r) => r.attempted);
  return {
    sat, absent: studentReports.filter((r) => !r.attempted),
    questions: questions.map((s) => tell(s.questionNumber, asQuestion(s), sat.map((r) => {
      const reply = r.questionBreakdown.find((b) => b.index === s.index);
      return { name: r.name, status: reply ? STATUS[reply.status] : 'left', answer: reply?.selectedAnswer };
    }))),
  };
}

/** The wrong answer that most students chose: what the class did not understand. */
export const trap = (t: Told): Chosen | undefined => t.picks.filter((p) => !p.right && p.names.length).sort((a, b) => b.names.length - a.names.length)[0];
export const share = (t: Told) => { const all = t.right.length + t.wrong.length + t.left.length; return all ? Math.round((t.right.length / all) * 100) : 0; };
export const hardFirst = (all: Told[]) => [...all].sort((a, b) => share(a) - share(b) || a.n - b.n);

/** The paper of one student. */
export const paperOf = (questions: Stat[], report: Report): SolvedLine[] => questions.map((s) => {
  const reply = report.questionBreakdown.find((b) => b.index === s.index);
  return {
    n: s.questionNumber, q: asQuestion(s), yours: (reply?.selectedAnswer ?? undefined) as Answer | undefined, status: reply ? STATUS[reply.status] : 'left',
    time: reply?.timeTaken ?? 0, chapter: s.chapter,
  };
});

/** Each subject of the paper and the share of right answers in it, the weakest first. */
export function bySubject(all: Told[]) {
  const of = new Map<string, Told[]>();
  for (const t of all) of.set(t.q.subject ?? '', [...(of.get(t.q.subject ?? '') ?? []), t]);
  const count = (ts: Told[], pick: (t: Told) => number) => ts.reduce((n, t) => n + pick(t), 0);
  return [...of].map(([name, ts]) => {
    const given = count(ts, (t) => t.right.length + t.wrong.length + t.left.length);
    return { name, questions: ts.length, right: given ? Math.round((count(ts, (t) => t.right.length) / given) * 100) : 0 };
  }).sort((a, b) => a.right - b.right);
}
