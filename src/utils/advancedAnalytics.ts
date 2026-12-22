export type DifficultyRow = {
  difficulty: 'easy' | 'moderate' | 'difficult' | 'highly_difficult' | string;
  idealTimeSec: number;
  totalQuestions: number;
  correctAnswered: {
    count: number;
    avgTime: number;
    inTime: number;
    lessTime: number;
    overTime: number;
    inTimeAvg?: number;
    lessTimeAvg?: number;
    overTimeAvg?: number;
  };
  wrongAnswered: {
    count: number;
    avgTime: number;
    inTime: number;
    lessTime: number;
    overTime: number;
    inTimeAvg?: number;
    lessTimeAvg?: number;
    overTimeAvg?: number;
  };
};

export type SubjectCountMap = Record<string, number>;

export type QuestionTypeMatrixStatus = 'correct' | 'wrong' | 'notAnswered';

export type QuestionTypeMatrixSubjects = {
  correct: SubjectCountMap;
  wrong: SubjectCountMap;
  notAnswered: SubjectCountMap;
};

export type QuestionTypeMatrixRow = {
  type: string;
  correct: SubjectCountMap;
  wrong: SubjectCountMap;
  notAnswered: SubjectCountMap;
  subjects?: QuestionTypeMatrixSubjects;
};

export type AnalyticsSubjectRef = {
  key: string;
  label: string;
};

export type AdvancedAnalyticsPayload = {
  difficultyTimeIntelligence: DifficultyRow[];
  subjects?: AnalyticsSubjectRef[];
  questionTypeMatrix: QuestionTypeMatrixRow[];
  conceptVsApplication: Array<{
    type: 'Concept' | 'Application' | string;
    accuracy: number;
    correct: number;
    wrong: number;
    notAnswered: number;
    totalTime: number;
    avgTimePerQuestion: number;
  }>;
  chapterWeakness: Array<{
    chapter: string;
    subject: string;
    accuracy: number;
    correct: number;
    errors: number;
    notAnswered: number;
  }>;
  aiObservations: string[];
  timeEfficiency: {
    avgTimePerSubject: Array<{ subject: string; avgTime: number; accuracy: number; totalQuestions: number }>;
    slowestSubject: string;
    fastestSubject: string;
    timeWastedOnWrongQuestions: number;
    efficiencyScore: number;
    totalTimeTaken: number;
  };
  visuals: {
    chapterHeatmap: Array<{ chapter: string; subject: string; accuracy: number }>;
    subjectPerformanceBars: Array<{ subject: string; accuracy: number; avgTime: number }>;
    outcomePie: Array<{ name: string; value: number }>;
    timeVsAccuracy: Array<{ subject: string; avgTime: number; accuracy: number }>;
  };
  recommendation: {
    riskLevel: 'High' | 'Medium' | 'Low' | string;
    focusAreas: string[];
    actionPlan: {
      today: string[];
      thisWeek: string[];
      beforeNextExam: string[];
    };
    strategy: string;
    confidenceTrend: string;
  } | null;
  metadata: {
    generatedAt: string;
    totalQuestionsAnalyzed: number;
  };
};

export const formatSeconds = (seconds: number) => {
  const safe = Math.max(0, Math.round(Number(seconds) || 0));
  const min = Math.floor(safe / 60);
  const sec = safe % 60;
  return `${min}m ${sec}s`;
};

export const difficultyLabel = (difficulty: string) => {
  const map: Record<string, string> = {
    easy: 'Easy',
    moderate: 'Moderate',
    difficult: 'Difficult',
    highly_difficult: 'Highly Difficult',
  };
  return map[difficulty] || difficulty;
};

/** Orange / blue / green only — matches Advanced dashboard palette */
export const chapterStrengthClass = (accuracy: number) => {
  if (accuracy < 60) return 'bg-orange-100 text-orange-800 border border-orange-200';
  if (accuracy < 80) return 'bg-blue-100 text-blue-800 border border-blue-200';
  return 'bg-green-100 text-green-800 border border-green-200';
};

export const heatmapCellClass = (accuracy: number) => {
  if (accuracy < 60) return 'bg-orange-500 text-white';
  if (accuracy < 80) return 'bg-blue-400 text-white';
  return 'bg-green-500 text-white';
};

export const formatTimeBucketCell = (
  count: number,
  avgSec?: number
): string => {
  const c = Math.max(0, Math.round(Number(count) || 0));
  const a = Math.max(0, Math.round(Number(avgSec) || 0));
  return `${c} ${a}`;
};

const SUBJECT_DISPLAY_LABELS: Record<string, string> = {
  physics: 'Physics',
  chemistry: 'Chemistry',
  maths: 'Maths',
  physics_iit: 'IIT Physics',
  chemistry_iit: 'IIT Chemistry',
  maths_iit: 'IIT Maths',
  biology: 'Biology',
  biology_iit: 'IIT Biology',
  science: 'Science',
  english: 'English',
  social: 'Social Science',
  computer: 'Computer Science',
  hindi: 'Hindi',
  sanskrit: 'Sanskrit',
  unknown: 'Unknown',
};

const SUBJECT_SHORT_LABELS: Record<string, string> = {
  physics: 'Phy',
  chemistry: 'Chem',
  maths: 'Math',
  physics_iit: 'IIT Phy',
  chemistry_iit: 'IIT Chem',
  maths_iit: 'IIT Math',
  biology: 'Bio',
  biology_iit: 'IIT Bio',
  science: 'Sci',
  english: 'Eng',
  social: 'Soc',
  computer: 'Comp',
  hindi: 'Hin',
  sanskrit: 'San',
  unknown: 'Unk',
};

/** Canonical exam-subject order. CBSE and IIT keys stay distinct. */
export const SUBJECT_SORT_ORDER = [
  'physics',
  'chemistry',
  'maths',
  'physics_iit',
  'chemistry_iit',
  'maths_iit',
  'biology',
  'biology_iit',
] as const;

const MATRIX_STATUSES: QuestionTypeMatrixStatus[] = ['correct', 'wrong', 'notAnswered'];

const titleCaseSubjectKey = (key: string): string =>
  key
    .split(/[_\s-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ');

/**
 * Normalize a subject key without mapping missing/unknown values onto Maths.
 * Empty input stays empty so callers can decide how to display it.
 */
export const normalizeSubjectKey = (raw: unknown): string => {
  const key = String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_');
  return key;
};

const iitBaseKey = (key: string): string | null =>
  key.endsWith('_iit') && key.length > 4 ? key.slice(0, -4) : null;

export const subjectDisplayLabel = (
  raw: unknown,
  payloadSubjects?: AnalyticsSubjectRef[]
): string => {
  const original = String(raw ?? '').trim();
  if (!original) return '';
  const key = normalizeSubjectKey(original);
  if (SUBJECT_DISPLAY_LABELS[key]) return SUBJECT_DISPLAY_LABELS[key];

  const payloadLabel = payloadSubjects?.find(
    (subject) => normalizeSubjectKey(subject.key) === key
  )?.label;
  if (payloadLabel && payloadLabel.trim()) return payloadLabel.trim();

  const iitBase = iitBaseKey(key);
  if (iitBase) {
    const baseLabel = SUBJECT_DISPLAY_LABELS[iitBase] || titleCaseSubjectKey(iitBase);
    return `IIT ${baseLabel}`;
  }
  return titleCaseSubjectKey(key);
};

export const subjectShortLabel = (raw: unknown): string => {
  const original = String(raw ?? '').trim();
  if (!original) return '';
  const key = normalizeSubjectKey(original);
  if (SUBJECT_SHORT_LABELS[key]) return SUBJECT_SHORT_LABELS[key];

  const iitBase = iitBaseKey(key);
  if (iitBase) {
    const baseShort = SUBJECT_SHORT_LABELS[iitBase] || titleCaseSubjectKey(iitBase);
    return `IIT ${baseShort}`;
  }
  return titleCaseSubjectKey(key);
};

export const compareSubjectKeys = (a: string, b: string): number => {
  const left = normalizeSubjectKey(a);
  const right = normalizeSubjectKey(b);
  const leftUnknown = left === 'unknown';
  const rightUnknown = right === 'unknown';
  if (leftUnknown && !rightUnknown) return 1;
  if (!leftUnknown && rightUnknown) return -1;

  const rankedSubjects = SUBJECT_SORT_ORDER as readonly string[];
  const leftRank = rankedSubjects.indexOf(left);
  const rightRank = rankedSubjects.indexOf(right);
  const leftKnown = leftRank !== -1;
  const rightKnown = rightRank !== -1;
  if (leftKnown || rightKnown) {
    if (!leftKnown) return 1;
    if (!rightKnown) return -1;
    return leftRank - rightRank;
  }
  return left.localeCompare(right);
};

export const sortSubjectKeys = (keys: Iterable<string>): string[] =>
  [...new Set([...keys].map((key) => normalizeSubjectKey(key)).filter(Boolean))].sort(
    compareSubjectKeys
  );

const asCountMap = (value: unknown): SubjectCountMap => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};
  const counts: SubjectCountMap = {};
  for (const [rawKey, rawCount] of Object.entries(value as Record<string, unknown>)) {
    const key = normalizeSubjectKey(rawKey);
    if (!key) continue;
    const numeric = Number(rawCount);
    if (!Number.isFinite(numeric)) continue;
    counts[key] = (counts[key] || 0) + numeric;
  }
  return counts;
};

/** Prefer the dynamic `subjects` map; otherwise sum every numeric key on the legacy row. */
export const getMatrixStatusCounts = (
  row: QuestionTypeMatrixRow | null | undefined,
  status: QuestionTypeMatrixStatus
): SubjectCountMap => {
  if (!row) return {};
  const nested = row.subjects?.[status];
  if (nested && typeof nested === 'object') return asCountMap(nested);
  return asCountMap(row[status]);
};

export const sumMatrixStatusCounts = (
  row: QuestionTypeMatrixRow | null | undefined,
  status: QuestionTypeMatrixStatus
): number =>
  Object.values(getMatrixStatusCounts(row, status)).reduce(
    (total, count) => total + (Number(count) || 0),
    0
  );

const collectKeysFromCountMaps = (maps: Array<SubjectCountMap | undefined>) => {
  const keys: string[] = [];
  maps.forEach((map) => {
    if (!map) return;
    Object.keys(map).forEach((key) => keys.push(key));
  });
  return keys;
};

export const collectAnalyticsSubjectKeys = (
  payload: Pick<
    AdvancedAnalyticsPayload,
    'subjects' | 'questionTypeMatrix' | 'chapterWeakness' | 'timeEfficiency' | 'visuals'
  > | null | undefined
): string[] => {
  if (!payload) return [];
  const keys: string[] = [];

  payload.subjects?.forEach((subject) => {
    if (subject?.key) keys.push(subject.key);
  });

  payload.questionTypeMatrix?.forEach((row) => {
    MATRIX_STATUSES.forEach((status) => {
      keys.push(...Object.keys(getMatrixStatusCounts(row, status)));
    });
  });

  payload.chapterWeakness?.forEach((row) => {
    if (row?.subject) keys.push(row.subject);
  });

  payload.timeEfficiency?.avgTimePerSubject?.forEach((row) => {
    if (row?.subject) keys.push(row.subject);
  });
  if (payload.timeEfficiency?.slowestSubject) keys.push(payload.timeEfficiency.slowestSubject);
  if (payload.timeEfficiency?.fastestSubject) keys.push(payload.timeEfficiency.fastestSubject);

  payload.visuals?.chapterHeatmap?.forEach((row) => {
    if (row?.subject) keys.push(row.subject);
  });
  payload.visuals?.subjectPerformanceBars?.forEach((row) => {
    if (row?.subject) keys.push(row.subject);
  });
  payload.visuals?.timeVsAccuracy?.forEach((row) => {
    if (row?.subject) keys.push(row.subject);
  });

  return sortSubjectKeys(keys);
};

export const resolveAnalyticsSubjects = (
  payload: Pick<
    AdvancedAnalyticsPayload,
    'subjects' | 'questionTypeMatrix' | 'chapterWeakness' | 'timeEfficiency' | 'visuals'
  > | null | undefined
): Array<{ key: string; label: string; shortLabel: string }> =>
  collectAnalyticsSubjectKeys(payload).map((key) => ({
    key,
    label: subjectDisplayLabel(key, payload?.subjects),
    shortLabel: subjectShortLabel(key),
  }));

export const formatSubjectBreakdown = (
  counts: SubjectCountMap | null | undefined,
  subjectKeys: string[]
): string => {
  const map = counts || {};
  const keys = sortSubjectKeys([
    ...subjectKeys,
    ...collectKeysFromCountMaps([map]),
  ]);
  if (keys.length === 0) return '';
  return keys.map((key) => `${subjectShortLabel(key)} ${Number(map[key]) || 0}`).join(' · ');
};

export const formatMatrixSubjectBreakdown = (
  row: QuestionTypeMatrixRow | null | undefined,
  status: QuestionTypeMatrixStatus,
  subjectKeys: string[]
): string => formatSubjectBreakdown(getMatrixStatusCounts(row, status), subjectKeys);

export const labelChapterRows = <T extends { chapter: string; subject: string }>(
  rows: T[] | null | undefined,
  payloadSubjects?: AnalyticsSubjectRef[]
): Array<T & { subjectLabel: string; chapterKey: string }> =>
  (rows || []).map((row) => {
    const subjectKey = normalizeSubjectKey(row.subject) || 'unknown';
    return {
      ...row,
      subject: subjectKey,
      subjectLabel: subjectDisplayLabel(subjectKey, payloadSubjects),
      chapterKey: `${subjectKey}::${row.chapter}`,
    };
  });

export const labelSubjectSeries = <T extends { subject: string }>(
  rows: T[] | null | undefined,
  payloadSubjects?: AnalyticsSubjectRef[]
): Array<T & { subjectLabel: string }> =>
  (rows || []).map((row) => {
    const subjectKey = normalizeSubjectKey(row.subject) || 'unknown';
    return {
      ...row,
      subject: subjectKey,
      subjectLabel: subjectDisplayLabel(subjectKey, payloadSubjects),
    };
  });

export const advancedAnalyticsMockData: AdvancedAnalyticsPayload = {
  difficultyTimeIntelligence: [
    {
      difficulty: 'easy',
      idealTimeSec: 30,
      totalQuestions: 8,
      correctAnswered: { count: 6, avgTime: 24, inTime: 4, lessTime: 1, overTime: 1 },
      wrongAnswered: { count: 2, avgTime: 36, inTime: 1, lessTime: 0, overTime: 1 },
    },
    {
      difficulty: 'moderate',
      idealTimeSec: 60,
      totalQuestions: 12,
      correctAnswered: { count: 7, avgTime: 68, inTime: 4, lessTime: 1, overTime: 2 },
      wrongAnswered: { count: 3, avgTime: 82, inTime: 1, lessTime: 0, overTime: 2 },
    },
    {
      difficulty: 'difficult',
      idealTimeSec: 90,
      totalQuestions: 7,
      correctAnswered: { count: 2, avgTime: 95, inTime: 1, lessTime: 0, overTime: 1 },
      wrongAnswered: { count: 3, avgTime: 126, inTime: 0, lessTime: 0, overTime: 3 },
    },
    {
      difficulty: 'highly_difficult',
      idealTimeSec: 120,
      totalQuestions: 3,
      correctAnswered: { count: 1, avgTime: 134, inTime: 0, lessTime: 0, overTime: 1 },
      wrongAnswered: { count: 1, avgTime: 148, inTime: 0, lessTime: 0, overTime: 1 },
    },
  ],
  questionTypeMatrix: [],
  conceptVsApplication: [],
  chapterWeakness: [],
  aiObservations: [
    'You are spending more time than required on Moderate Physics questions.',
    'Application-based Mathematics questions need targeted timed drills.',
  ],
  timeEfficiency: {
    avgTimePerSubject: [
      { subject: 'physics', avgTime: 85, accuracy: 56, totalQuestions: 8 },
      { subject: 'chemistry', avgTime: 63, accuracy: 68, totalQuestions: 10 },
      { subject: 'maths', avgTime: 77, accuracy: 59, totalQuestions: 12 },
    ],
    slowestSubject: 'physics',
    fastestSubject: 'chemistry',
    timeWastedOnWrongQuestions: 545,
    efficiencyScore: 0.34,
    totalTimeTaken: 3120,
  },
  visuals: {
    chapterHeatmap: [],
    subjectPerformanceBars: [],
    outcomePie: [
      { name: 'Correct', value: 16 },
      { name: 'Wrong', value: 9 },
      { name: 'Skipped', value: 5 },
    ],
    timeVsAccuracy: [],
  },
  recommendation: {
    riskLevel: 'Medium',
    focusAreas: ['Electrostatics', 'Organic Chemistry'],
    actionPlan: {
      today: ['Revise Electrostatics notes', 'Solve 20 Organic reaction MCQs'],
      thisWeek: ['Take two timed sectional mocks', 'Audit wrong answers and classify mistakes'],
      beforeNextExam: ['One full test with exam constraints', 'Revision sprint on weak concepts'],
    },
    strategy: 'Improve time management in moderate questions',
    confidenceTrend: 'Improving',
  },
  metadata: {
    generatedAt: new Date().toISOString(),
    totalQuestionsAnalyzed: 30,
  },
};
