import { DEFAULT_ASSERTION_REASON_DIRECTIONS, formatMatchColumnLines, matchAnswerToOptions, parseMatchColumnLines, plainPaperText, type PdfQuestionRow } from '../../lib/exam-paper-rows.ts';
import { rightOnes, type Choice, type Kind, type Question } from '../shared/question.ts';

export type OfficeQuestion = Question & { sharedMatterId?: string; sharedMatterKind?: string; displayOrder?: number; needsReview?: boolean; reviewNote?: string };
export type OptionLine = { text: string; right: boolean };
export type QuestionForm = {
  kind: Exclude<Kind, 'text'>; subject: string; section: string; text: string; image: string; shared: string; sharedId: string; sharedKind: string; assertion: string; reason: string; one: string; two: string;
  options: OptionLine[]; number: string; marks: string; minus: string; why: string; chapter: string; difficulty: string;
  /** Two columns whose answer is stored in words, with nothing to choose from. */
  bare?: boolean;
};
export const LEVELS = [{ value: 'easy', label: 'Easy' }, { value: 'moderate', label: 'Middle' }, { value: 'difficult', label: 'Hard' }, { value: 'highly_difficult', label: 'Very hard' }];
/** The four answers every question with assertion and reason has. */
export const REASONING = ['Both A and R are true, and R is the correct explanation of A.', 'Both A and R are true, but R is not the correct explanation of A.', 'A is true, but R is false.', 'A is false, but R is true.'];
const four = (list: OptionLine[]) => [...list, ...Array.from({ length: Math.max(0, 4 - list.length) }, () => ({ text: '', right: false }))];
const words = (o: Choice) => (typeof o === 'string' ? o : o.text ?? '');

export function questionForm(q?: Partial<OfficeQuestion>, subject = 'maths'): QuestionForm {
  const right = q ? rightOnes({ options: q.options, correctAnswer: q.correctAnswer }) : [];
  return {
    kind: !q?.questionType || q.questionType === 'text' ? 'mcq' : q.questionType, subject: q?.subject ?? subject, section: q?.sectionHeading ?? '', text: q?.questionText ?? '', image: q?.questionImage ?? '', shared: q?.sharedMatterText ?? '', sharedId: q?.sharedMatterId ?? '', sharedKind: q?.sharedMatterKind ?? '', assertion: q?.assertionText ?? '', reason: q?.reasonText ?? '',
    one: formatMatchColumnLines(q?.matchColumnI), two: formatMatchColumnLines(q?.matchColumnII), options: four((q?.options ?? []).map((o, i) => ({ text: words(o), right: right.includes(i) }))), number: q?.questionType === 'integer' ? String(q.correctAnswer ?? '') : '',
    marks: String(q?.marks ?? 1), minus: String(q?.negativeMarks ?? 0), why: q?.explanation ?? '', chapter: q?.chapter === 'General' ? '' : q?.chapter ?? '', difficulty: q?.difficulty ?? 'moderate', bare: q?.questionType === 'match_following' && !q.options?.length && Boolean(q.correctAnswer),
  };
}
/** A question that was read from a paper. Its answer may be a letter, the words or a number. The paper says nothing sure about marks: each counts 1. */
export function formOfRow(r: PdfQuestionRow, subjects: string[]): QuestionForm {
  const texts = [r.option1, r.option2, r.option3, r.option4].map(plainPaperText).filter(Boolean), right = matchAnswerToOptions(r.correctAnswer, texts, r.questionType === 'multiple'), number = String(r.correctAnswer || r.integerAnswer || '').replace(/,/g, '').match(/[+-]?\d+/)?.[0] ?? '', subject = r.subject?.toLowerCase();
  return { ...questionForm({ questionType: r.questionType, subject: subjects.includes(subject) ? subject : subjects.length === 1 ? subjects[0] : '', questionText: r.questionText, questionImage: r.questionType === 'assertion_reason' ? '' : r.questionImage, sharedMatterText: r.sharedMatterText || r.passageText, sharedMatterId: r.sharedMatterId || r.passageId, sharedMatterKind: r.sharedMatterKind, assertionText: r.assertionText, reasonText: r.reasonText, matchColumnI: r.matchColumnI, matchColumnII: r.matchColumnII, explanation: r.explanation }), options: four(texts.map((text, i) => ({ text, right: right.includes(i) }))), number: r.questionType === 'integer' ? number : '' };
}

/** The stored answer stays as it is. The server allows it only with two lines or more in both columns. */
const keepsAnswer = (f: QuestionForm) => Boolean(f.bare) && f.kind === 'match_following' && !f.options.some((o) => o.text.trim()) && [f.one, f.two].every((t) => parseMatchColumnLines(t).length > 1);
export type QuestionMistakes = Partial<Record<keyof QuestionForm, string>>;
const plain = (t: string) => plainPaperText(t).toLowerCase().replace(/\s+/g, ' ');
export function questionMistakes(f: QuestionForm): QuestionMistakes {
  const filled = f.options.filter((o) => o.text.trim()), pairs = f.kind === 'assertion_reason', match = f.kind === 'match_following';
  const options = f.kind === 'integer' || keepsAnswer(f) ? '' : filled.length < 2 ? 'Write at least two answers.' : new Set(filled.map((o) => plain(o.text))).size < filled.length ? 'Two answers are the same.' : !filled.some((o) => o.right) ? 'Mark the right answer.' : '';
  const all: QuestionMistakes = {
    subject: f.subject ? '' : 'Choose the subject.', text: pairs || f.text.trim() || f.image ? '' : 'Write the question, or add a picture of it.', assertion: pairs && !f.assertion.trim() ? 'Write the assertion.' : '', reason: pairs && !f.reason.trim() ? 'Write the reason.' : '',
    one: match && !parseMatchColumnLines(f.one).length ? 'Write the first column.' : '', two: match && !parseMatchColumnLines(f.two).length ? 'Write the second column.' : '', options,
    number: f.kind === 'integer' && !/^[+-]?\d+$/.test(f.number.trim()) ? 'Write a whole number, for example 12 or -3.' : '', // the server cuts 4.5 to 4
    marks: +f.marks > 0 ? '' : 'More than 0.', minus: f.minus.trim() === '' || +f.minus >= 0 ? '' : 'Write 0 or more.',
  };
  return Object.fromEntries(Object.entries(all).filter(([, t]) => t));
}

/** What the server saves. Sums are kept as plain signs, never with $: all the apps can show them. */
export function questionBody(f: QuestionForm) {
  const options = f.kind === 'integer' ? [] : f.options.filter((o) => o.text.trim()).map((o) => ({ text: plainPaperText(o.text), isCorrect: o.right })), right = options.filter((o) => o.isCorrect).map((o) => o.text), pairs = f.kind === 'assertion_reason', match = f.kind === 'match_following', shared = plainPaperText(f.shared);
  return {
    questionType: f.kind, questionText: plainPaperText(f.text), questionImage: f.image, ...(!keepsAnswer(f) && { options, correctAnswer: f.kind === 'integer' ? +f.number : f.kind === 'multiple' ? right : right[0] }), marks: +f.marks, negativeMarks: +f.minus || 0, explanation: plainPaperText(f.why), subject: f.subject, chapter: f.chapter.trim(), difficulty: f.difficulty,
    sectionHeading: f.section.trim(),
    sharedMatterId: shared ? f.sharedId : '', sharedMatterText: shared || (pairs ? DEFAULT_ASSERTION_REASON_DIRECTIONS : ''), sharedMatterKind: (shared && f.sharedKind) || (pairs ? 'assertion_reason' : shared ? 'case' : ''), applySharedMatterToGroup: Boolean(f.sharedId && shared),
    assertionText: pairs ? plainPaperText(f.assertion) : '', reasonText: pairs ? plainPaperText(f.reason) : '', matchColumnI: match ? parseMatchColumnLines(f.one) : [], matchColumnII: match ? parseMatchColumnLines(f.two) : [],
  };
}
/** The same as the students will see it, before it is saved. */
export const asQuestion = (f: QuestionForm, id = 'new'): Question => ({ _id: id, ...questionBody(f) });

/** Texts that stand before several questions, once each. */
export const sharedTexts = (all: OfficeQuestion[]) => [...new Map(all.filter((q) => q.sharedMatterId && q.sharedMatterKind === 'case' && q.sharedMatterText).map((q) => [q.sharedMatterId!, q.sharedMatterText!]))].map(([id, text]) => ({ id, text }));

export const TEMPLATE = [
  ['questionText', 'questionImage', 'questionType', 'subject', 'displayOrder', 'sectionHeading', 'marks', 'negativeMarks', 'chapter', 'difficulty', 'questionCategory', 'conceptType', 'explanation', 'option1', 'option2', 'option3', 'option4', 'correctAnswer', 'correctAnswers', 'integerAnswer', 'assertionText', 'reasonText'],
  ['Define electric current.', '', 'mcq', 'physics', 1, 'Physics', 4, 1, 'Current Electricity', 'moderate', 'Theory', 'Concept', 'By definition', 'Rate of flow of charge', 'Rate of flow of energy', 'Rate of flow of mass', 'Rate of flow of momentum', 'a', '', '', '', ''],
  ['Which are prime numbers?', '', 'multiple', 'maths', 2, 'Maths', 2, 0.5, 'Number Theory', 'easy', 'Theory', 'Concept', 'Only 1 and the number itself divide it', 2, 3, 4, 5, '', 'a,b,d', '', '', ''],
  ['Find x when 2x = 10', '', 'integer', 'maths', 3, 'Maths', 4, 1, 'Algebra', 'moderate', 'Numerical', 'Application', '10 divided by 2', '', '', '', '', '', '', 5, '', ''],
  ['', '', 'assertion_reason', 'physics', 4, 'Physics', 4, 1, 'Friction', 'moderate', 'Theory', 'Concept', '', ...REASONING, 'a', '', '', 'Oil makes a machine run smoothly.', 'Oil lowers the friction between the parts.'],
];
export const EXAM_TEMPLATE = [
  ['title', 'description', 'examType', 'classNumber', 'subject', 'maxAttempts', 'board', 'duration', 'totalQuestions', 'totalMarks', 'instructions', 'startDate', 'endDate', 'filterType', 'targetSchools'],
  ['Mains mock test 1', 'First test of the year', 'mains', '10', 'maths', 1, 'CBSE', 180, 90, 360, 'Read every question carefully', '2027-01-25T10:00:00', '2027-01-25T13:00:00', 'all-schools', ''],
];
