import { exportMathText } from './export-math.ts';

/** Rules for the questions that the server reads from a paper (PDF or Word). Used by the exam editor of both the old and the new office screens. */

export const DEFAULT_ASSERTION_REASON_DIRECTIONS = `Directions: Each question below consists of an Assertion (A) and a Reason (R). Choose the correct option:
(a) Both A and R are true, and R is the correct explanation of A.
(b) Both A and R are true, but R is not the correct explanation of A.
(c) A is true, but R is false.
(d) A is false, but R is true.`;

export type PdfQuestionRow = {
  row: number;
  questionNumber?: number;
  questionText: string;
  questionType: 'mcq' | 'multiple' | 'integer' | 'assertion_reason' | 'match_following';
  subject: string;
  marks: number;
  option1: string;
  option2: string;
  option3: string;
  option4: string;
  correctAnswer: string;
  integerAnswer?: string;
  explanation: string;
  questionImage?: string;
  hasFigure?: boolean;
  passageId?: string;
  passageText?: string;
  sharedMatterId?: string;
  sharedMatterText?: string;
  sharedMatterKind?: '' | 'case' | 'assertion_reason' | 'match_following';
  assertionText?: string;
  reasonText?: string;
  matchColumnI?: Array<{ key?: string; text?: string }>;
  matchColumnII?: Array<{ key?: string; text?: string }>;
  solvable?: boolean;
  validationFlags?: string[];
  validationNote?: string;
};

export function looksLikeArDirectionsText(text?: string) {
  const t = String(text || '').trim();
  if (!t) return false;
  // Reject PDF page dumps that merely contain the a/b/c/d lines somewhere
  if (t.length > 550) return false;
  if (/\bCODE\s*:/i.test(t)) return false;
  if (/www\.asliprep\.com/i.test(t)) return false;
  if (/--\s*\d+\s*of\s*\d+\s*--/i.test(t)) return false;
  if (/Case\s*[-–]?\s*Based/i.test(t)) return false;
  if (/Integer\s+Type|Single\s+Correct|Match\s+the\s+Following/i.test(t)) return false;
  const qStems = t.match(/(?:^|\n)\s*\d{1,3}\.\s+\S/g);
  if (qStems && qStems.length >= 2) return false;
  return (
    /correct explanation of A/i.test(t) ||
    (/Both A and R are true/i.test(t) && /A is false,\s*but R is true/i.test(t))
  );
}

export function questionLooksLikeAssertionReason(q: {
  questionType?: string;
  assertionText?: string;
  reasonText?: string;
  questionText?: string;
  options?: Array<string | { text?: string }>;
  option1?: string;
  option2?: string;
  option3?: string;
  option4?: string;
}) {
  const stem = String(q.questionText || '');
  // Must have A:/R: in the stem — do not trust type alone (Gemini mis-tags MCQs)
  if (/\bA\s*[:：]\s*\S/.test(stem) && /\bR\s*[:：]\s*\S/.test(stem)) return true;
  if (String(q.assertionText || '').trim() && String(q.reasonText || '').trim()) return true;
  return false;
}

/** Normalize extract rows in the browser so AR directions always show even if API is old. */
export function stripDuplicateMatterFromStemClient(stem: string, matter: string) {
  let s = String(stem || '').trim();
  const m = String(matter || '').trim();
  if (!s || !m || m.length < 20) return s;
  const sLower = s.toLowerCase();
  const mLower = m.toLowerCase();
  if (sLower.startsWith(mLower)) {
    return s.slice(m.length).replace(/^[\s\n:;.\-–—]+/, '').trim() || s;
  }
  if (/^Case\s*(?:I{1,3}|IV|\d+)/i.test(m) && /^Case\s*(?:I{1,3}|IV|\d+)/i.test(s)) {
    const qStart = s.search(
      /\b(?:Using|According|For|Which|What|Calculate|Find|The magnitude|In the|Based on|From the)\b/i,
    );
    if (qStart > 40) return s.slice(qStart).trim();
  }
  return s;
}

export function splitInlineCaseStudyClient(stem: string) {
  const text = String(stem || '').replace(/\s+/g, ' ').trim();
  if (!/^(?:Case\s*Study|Case\s*(?:I{1,3}|IV|\d+))\s*[:.\-]/i.test(text) || text.length < 120 || !text.includes('?')) {
    return null;
  }
  const cueRe = /(?:^|[.!?]\s+)((?:Using|According|Which|What|Calculate|Find|Based\s+on|From\s+the|In\s+[^?.!]{0,90}\bwhich)\b[^?]{6,220}\?)/gi;
  let chosen: { start: number; question: string } | null = null;
  let match: RegExpExecArray | null;
  while ((match = cueRe.exec(text))) {
    const start = match.index + match[0].indexOf(match[1]);
    if (start >= 80) chosen = { start, question: match[1].trim() };
  }
  if (!chosen) return null;
  const passage = text.slice(0, chosen.start).replace(/[\s;:,-]+$/, '').trim();
  return passage.length >= 80 ? { passage, question: chosen.question } : null;
}

export function stripInlineMatchColumnsClient(stem: string, columnI: unknown, columnII: unknown) {
  const text = String(stem || '').replace(/\s+/g, ' ').trim();
  if (!Array.isArray(columnI) || !Array.isArray(columnII) || columnI.length < 2 || columnII.length < 2) return text;
  const occurrences = [...text.matchAll(/\bColumn\s*I\b/gi)];
  if (occurrences.length >= 2 && (occurrences[1].index || 0) > 20) {
    return text.slice(0, occurrences[1].index).trim();
  }
  const inlineRows = text.search(/\s+[A-D]\s*[.):]\s*[^?]{2,80}\s+[B-D]\s*[.):]/i);
  return inlineRows > 20 ? text.slice(0, inlineRows).trim() : text;
}

export function stripPaperDirectionsClient(stem: string) {
  let s = String(stem || '').trim();
  if (!s) return s;
  s = s.replace(
    /^(?:Directions\s*:\s*)?Each\s+question\s+has\s+four\s+choices[\s\S]*?(?:Choose\s+the\s+correct\s+answer\.?\s*)+/i,
    '',
  );
  s = s.replace(
    /^(?:Directions\s*:\s*)?(?:Each\s+question\s+(?:below\s+consists\s+of|is\s+followed\s+by)[\s\S]*?(?:A is false,\s*but R is true\.?\s*)+)/i,
    '',
  );
  s = s.replace(
    /^(?:Directions\s*:\s*)?Following\s+questions\s+have\s+(?:four\s+statements|statements)[\s\S]*?(?:choose\s+the\s+correct\s+matching[^\n]*\n?)/i,
    '',
  );
  return s.trim();
}

export function preserveExtractedMathText(value: unknown): string {
  return exportMathText(String(value ?? ''));
}

export function normalizeExtractedPdfRows(rows: any[]): any[] {
  return (rows || []).map((row, idx) => {
    const stemRaw = stripPaperDirectionsClient(preserveExtractedMathText(row.questionText || ''));
    const isAr = questionLooksLikeAssertionReason({ ...row, questionText: stemRaw });
    const isRealMatch =
      row.questionType === 'match_following' ||
      (/Column\s*I\b/i.test(stemRaw) && /Column\s*II\b/i.test(stemRaw)) ||
      /match\s+(?:the\s+following|each|physical|the\s+branch|the\s+scientific|the\s+steps|the\s+invention)/i.test(
        stemRaw,
      );

    // Drop false Match matter / flags stamped onto normal MCQs
    let next = {
      ...row,
      row: row.row || idx + 1,
      questionText: stemRaw,
      option1: preserveExtractedMathText(row.option1),
      option2: preserveExtractedMathText(row.option2),
      option3: preserveExtractedMathText(row.option3),
      option4: preserveExtractedMathText(row.option4),
      explanation: preserveExtractedMathText(row.explanation),
      assertionText: preserveExtractedMathText(row.assertionText),
      reasonText: preserveExtractedMathText(row.reasonText),
      correctAnswer: preserveExtractedMathText(row.correctAnswer),
      ...(row.sharedMatterText != null && String(row.sharedMatterText) !== ''
        ? { sharedMatterText: preserveExtractedMathText(row.sharedMatterText) }
        : {}),
    };
    const inlineCase = splitInlineCaseStudyClient(next.questionText);
    if (inlineCase && !String(next.sharedMatterText || next.passageText || '').trim()) {
      next = {
        ...next,
        questionText: inlineCase.question,
        sharedMatterText: inlineCase.passage,
        passageText: inlineCase.passage,
        sharedMatterKind: 'case',
        sharedMatterId: next.sharedMatterId || next.passageId || `CASE-${idx + 1}`,
        passageId: next.passageId || next.sharedMatterId || `CASE-${idx + 1}`,
      };
    }
    if (next.questionType === 'match_following') {
      next.questionText = stripInlineMatchColumnsClient(
        next.questionText,
        next.matchColumnI,
        next.matchColumnII,
      );
    }
    if (!isRealMatch && (next.sharedMatterKind === 'match_following' || /Match table columns missing/i.test(String(next.validationNote || '')))) {
      const flags = (next.validationFlags || []).filter((f: string) => f !== 'needs_figure');
      next = {
        ...next,
        sharedMatterKind: next.sharedMatterKind === 'match_following' ? '' : next.sharedMatterKind,
        sharedMatterText:
          next.sharedMatterKind === 'match_following' ? '' : next.sharedMatterText,
        sharedMatterId: next.sharedMatterKind === 'match_following' ? '' : next.sharedMatterId,
        validationFlags: flags,
        validationNote: flags.length ? next.validationNote : '',
        solvable: flags.length === 0 && next.answerConflict !== true,
      };
    }

    // Demote false Assertion–Reason (Single Correct that got AR Directions)
    if (
      !isAr &&
      (next.questionType === 'assertion_reason' ||
        next.sharedMatterKind === 'assertion_reason' ||
        looksLikeArDirectionsText(next.sharedMatterText))
    ) {
      const clearAr =
        next.sharedMatterKind === 'assertion_reason' ||
        looksLikeArDirectionsText(next.sharedMatterText);
      next = {
        ...next,
        questionType: next.questionType === 'assertion_reason' ? 'mcq' : next.questionType,
        assertionText: '',
        reasonText: '',
        sharedMatterKind: clearAr ? '' : next.sharedMatterKind,
        sharedMatterText: clearAr ? '' : next.sharedMatterText,
        sharedMatterId: clearAr ? '' : next.sharedMatterId,
      };
    }

    // Case card already shows the passage — strip it from the question body
    const matter = String(next.sharedMatterText || next.passageText || '').trim();
    if (
      matter &&
      !isAr &&
      (next.sharedMatterKind === 'case' ||
        next.sharedMatterKind === 'match_following' ||
        next.passageId ||
        /^Case\s*(?:I{1,3}|IV|\d+)/i.test(matter))
    ) {
      next = {
        ...next,
        questionText: stripDuplicateMatterFromStemClient(String(next.questionText || ''), matter),
      };
    }

    if (!isAr) return next;

    const flags = (next.validationFlags || []).filter((f: string) => f !== 'needs_figure');

    return {
      ...next,
      questionType: 'assertion_reason',
      sharedMatterKind: 'assertion_reason',
      sharedMatterId: next.sharedMatterId || 'AR1',
      sharedMatterText: DEFAULT_ASSERTION_REASON_DIRECTIONS,
      questionImage: '',
      hasFigure: false,
      validationFlags: flags,
      validationNote:
        flags.length === 0
          ? ''
          : flags.includes('missing_answer')
            ? 'Correct answer missing'
            : String(next.validationNote || '').replace(/Match table columns missing.*/i, '').trim(),
      solvable: flags.length === 0 && next.answerConflict !== true,
    };
  });
}

/**
 * Add a blank, flagged row for every printed question number the extractor
 * could not read, so the admin can type it in instead of losing it.
 */
export function withMissingPdfRows(rows: PdfQuestionRow[], missingNumbers: number[]): PdfQuestionRow[] {
  const present = new Set(rows.map((r) => Number(r.questionNumber)).filter((n) => n > 0));
  const missing = [...new Set(missingNumbers)].filter((n) => !present.has(n));
  if (!missing.length) return rows;
  const subjectNear = (n: number) => {
    const before = rows
      .filter((r) => Number(r.questionNumber) > 0 && Number(r.questionNumber) < n && r.subject)
      .sort((a, b) => Number(b.questionNumber) - Number(a.questionNumber))[0];
    return before?.subject || rows.find((r) => r.subject)?.subject || '';
  };
  const blanks: PdfQuestionRow[] = missing.map((n) => ({
    row: n,
    questionNumber: n,
    questionText: '',
    questionType: 'mcq',
    subject: subjectNear(n),
    marks: 1,
    option1: '',
    option2: '',
    option3: '',
    option4: '',
    correctAnswer: '',
    explanation: '',
    solvable: false,
    validationFlags: ['missing_from_pdf'],
    validationNote: 'Not found in the PDF — click Edit to type this question in, or Remove the row.',
  }));
  return [...rows, ...blanks].sort((a, b) => {
    const an = Number(a.questionNumber) > 0 ? Number(a.questionNumber) : Number.MAX_SAFE_INTEGER;
    const bn = Number(b.questionNumber) > 0 ? Number(b.questionNumber) : Number.MAX_SAFE_INTEGER;
    return an - bn;
  });
}

export function formatMatchColumnLines(
  cols: Array<{ key?: string; text?: string }> | undefined,
): string {
  if (!Array.isArray(cols) || cols.length === 0) return '';
  return cols
    .map((c) => {
      const key = String(c?.key || '').trim();
      const text = String(c?.text || '').trim();
      if (!text) return '';
      return key ? `${key}. ${text}` : text;
    })
    .filter(Boolean)
    .join('\n');
}

export function parseMatchColumnLines(raw: string): Array<{ key: string; text: string }> {
  return String(raw || '')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = line.match(/^([A-D]|\d{1,2})\s*[.):\-]?\s*(.*)$/i);
      if (m) return { key: m[1], text: String(m[2] || '').trim() };
      return { key: '', text: line };
    })
    .filter((x) => x.text);
}

/**
 * Uploaded papers stored maths as "$…$", which showed as dollar signs in the
 * editor, previews and student views. Convert it to plain readable symbols
 * (√, ∛, ², ⁵⁄₉, ×, ≤ …) before saving, so no "$" is ever stored.
 */
export function plainPaperText(value: unknown): string {
  return exportMathText(String(value ?? '')).trim();
}

/** Text as compared for answers: no $, LaTeX spacing, case or trailing dots. */
export function answerMatchKey(value: unknown): string {
  return plainPaperText(value)
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[.;:]+$/, '');
}

/**
 * Which options an extracted answer refers to. Answers arrive as letters
 * ("b", "a, c", "A and D"), as the option text (often with "$" or different
 * spacing), or as several option texts joined by commas. Splitting on commas
 * broke answers like "The HCF(a, b) is always…" (Q15 failed), and an unmatched
 * single answer left no option correct, so students who chose it were marked wrong.
 */
export function matchAnswerToOptions(answer: unknown, optionTexts: string[], multiple: boolean): number[] {
  const raw = String(answer ?? '').trim();
  if (!raw || !optionTexts.length) return [];
  const keys = optionTexts.map(answerMatchKey);
  const whole = answerMatchKey(raw);
  const exact = keys.findIndex((k) => k && k === whole);
  if (exact >= 0) return [exact];
  const toIndex = (letter: string) => letter.toUpperCase().charCodeAt(0) - 65;
  // "b", "(a), (c)", "A and D", "a/b" — whole answer is letters only.
  const letterList = /^\(?[a-f]\)?(?:\s*(?:,|&|and|\/)\s*\(?[a-f]\)?)*\.?$/i.test(raw)
    ? [...raw.matchAll(/\b([a-f])\b/gi)].map((m) => toIndex(m[1]))
    : [];
  // "B) …" / "Option C." — a labelled single letter (never "a line …").
  const labelled = raw.match(/^(?:option\s*)?\(?([a-f])(?:\)|\.|:|$)/i);
  const letters = letterList.length ? letterList : labelled ? [toIndex(labelled[1])] : [];
  const validLetters = letters.filter((i) => i >= 0 && i < optionTexts.length);
  if (validLetters.length) return multiple ? [...new Set(validLetters)] : [validLetters[0]];
  // Option texts contained in the answer (longest first so "x+1" does not steal "x+10").
  const contained = keys
    .map((k, i) => ({ k, i }))
    .filter(({ k }) => k.length >= 1 && whole.includes(k))
    .sort((a, b) => b.k.length - a.k.length);
  if (contained.length) return multiple ? contained.map((c) => c.i).sort((a, b) => a - b) : [contained[0].i];
  // Answer is a shortened form of one option ("The HCF(a, b) is always 1" vs the full option).
  const prefixed = keys.findIndex((k) => whole.length >= 6 && k.startsWith(whole));
  return prefixed >= 0 ? [prefixed] : [];
}
