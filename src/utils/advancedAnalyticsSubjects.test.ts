// Run: node --test src/utils/advancedAnalyticsSubjects.test.ts  (Node >= 22.18 strips types)
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  collectAnalyticsSubjectKeys,
  formatMatrixSubjectBreakdown,
  getMatrixStatusCounts,
  labelChapterRows,
  labelSubjectSeries,
  resolveAnalyticsSubjects,
  subjectDisplayLabel,
  subjectShortLabel,
  sumMatrixStatusCounts,
  type AdvancedAnalyticsPayload,
  type QuestionTypeMatrixRow,
} from './advancedAnalytics.ts';

const emptyVisuals: AdvancedAnalyticsPayload['visuals'] = {
  chapterHeatmap: [],
  subjectPerformanceBars: [],
  outcomePie: [],
  timeVsAccuracy: [],
};

const emptyTimeEfficiency: AdvancedAnalyticsPayload['timeEfficiency'] = {
  avgTimePerSubject: [],
  slowestSubject: '',
  fastestSubject: '',
  timeWastedOnWrongQuestions: 0,
  efficiencyScore: 0,
  totalTimeTaken: 0,
};

const payload = (
  partial: Partial<AdvancedAnalyticsPayload>
): AdvancedAnalyticsPayload => ({
  difficultyTimeIntelligence: [],
  questionTypeMatrix: [],
  conceptVsApplication: [],
  chapterWeakness: [],
  aiObservations: [],
  timeEfficiency: emptyTimeEfficiency,
  visuals: emptyVisuals,
  recommendation: null,
  metadata: { generatedAt: '2026-12-22T00:00:00.000Z', totalQuestionsAnalyzed: 0 },
  ...partial,
});

const pcmRow = (
  type: string,
  correct: Record<string, number>,
  wrong: Record<string, number> = {},
  notAnswered: Record<string, number> = {}
): QuestionTypeMatrixRow => ({
  type,
  correct,
  wrong,
  notAnswered,
});

test('canonical CBSE and IIT labels stay distinct', () => {
  assert.equal(subjectDisplayLabel('physics'), 'Physics');
  assert.equal(subjectDisplayLabel('physics_iit'), 'IIT Physics');
  assert.equal(subjectDisplayLabel('chemistry'), 'Chemistry');
  assert.equal(subjectDisplayLabel('chemistry_iit'), 'IIT Chemistry');
  assert.equal(subjectDisplayLabel('maths'), 'Maths');
  assert.equal(subjectDisplayLabel('maths_iit'), 'IIT Maths');
  assert.equal(subjectDisplayLabel('biology'), 'Biology');
  assert.equal(subjectDisplayLabel('biology_iit'), 'IIT Biology');
  assert.equal(subjectShortLabel('physics'), 'Phy');
  assert.equal(subjectShortLabel('physics_iit'), 'IIT Phy');
  assert.equal(subjectShortLabel('maths'), 'Math');
  assert.equal(subjectShortLabel('maths_iit'), 'IIT Math');
});

test('non-PCM and unknown labels use the shared display names', () => {
  assert.equal(subjectDisplayLabel('science'), 'Science');
  assert.equal(subjectDisplayLabel('english'), 'English');
  assert.equal(subjectDisplayLabel('social'), 'Social Science');
  assert.equal(subjectDisplayLabel('computer'), 'Computer Science');
  assert.equal(subjectDisplayLabel('hindi'), 'Hindi');
  assert.equal(subjectDisplayLabel('sanskrit'), 'Sanskrit');
  assert.equal(subjectDisplayLabel('unknown'), 'Unknown');
  assert.equal(subjectShortLabel('science'), 'Sci');
  assert.equal(subjectShortLabel('english'), 'Eng');
  assert.equal(subjectShortLabel('social'), 'Soc');
  assert.equal(subjectShortLabel('computer'), 'Comp');
  assert.equal(subjectShortLabel('unknown'), 'Unk');
});

test('fallback labels title-case unknown keys and keep IIT suffix distinct', () => {
  assert.equal(subjectDisplayLabel('accountancy'), 'Accountancy');
  assert.equal(subjectDisplayLabel('accountancy_iit'), 'IIT Accountancy');
  assert.equal(subjectShortLabel('accountancy_iit'), 'IIT Accountancy');
  assert.equal(subjectDisplayLabel(''), '');
  assert.equal(subjectDisplayLabel(null), '');
});

test('missing or unknown subjects are never treated as Maths', () => {
  assert.equal(subjectDisplayLabel(''), '');
  assert.notEqual(subjectDisplayLabel('unknown'), 'Maths');
  assert.notEqual(subjectDisplayLabel('biology'), 'Maths');
  assert.deepEqual(
    collectAnalyticsSubjectKeys(
      payload({
        questionTypeMatrix: [pcmRow('MCQ', { unknown: 2, biology: 1 })],
      })
    ),
    ['biology', 'unknown']
  );
});

test('subject ordering keeps CBSE, IIT, other subjects, then unknown', () => {
  assert.deepEqual(
    collectAnalyticsSubjectKeys(
      payload({
        subjects: [
          { key: 'unknown', label: 'Unknown' },
          { key: 'english', label: 'English' },
          { key: 'biology_iit', label: 'IIT Biology' },
          { key: 'physics_iit', label: 'IIT Physics' },
          { key: 'maths', label: 'Maths' },
          { key: 'science', label: 'Science' },
          { key: 'physics', label: 'Physics' },
          { key: 'biology', label: 'Biology' },
        ],
      })
    ),
    [
      'physics',
      'maths',
      'physics_iit',
      'biology',
      'biology_iit',
      'english',
      'science',
      'unknown',
    ]
  );
});

test('legacy PCM payload sums physics, chemistry and maths and keeps PCM tooltip text', () => {
  const row = pcmRow(
    'MCQ',
    { physics: 3, chemistry: 2, maths: 1 },
    { physics: 1, chemistry: 0, maths: 2 },
    { physics: 0, chemistry: 1, maths: 1 }
  );
  const data = payload({ questionTypeMatrix: [row] });
  const keys = collectAnalyticsSubjectKeys(data);

  assert.equal(sumMatrixStatusCounts(row, 'correct'), 6);
  assert.equal(sumMatrixStatusCounts(row, 'wrong'), 3);
  assert.equal(sumMatrixStatusCounts(row, 'notAnswered'), 2);
  assert.deepEqual(keys, ['physics', 'chemistry', 'maths']);
  assert.equal(formatMatrixSubjectBreakdown(row, 'correct', keys), 'Phy 3 · Chem 2 · Math 1');
  assert.equal(formatMatrixSubjectBreakdown(row, 'wrong', keys), 'Phy 1 · Chem 0 · Math 2');
});

test('new subjects payload with regular PCM prefers the dynamic subjects map', () => {
  const row: QuestionTypeMatrixRow = {
    type: 'MCQ',
    correct: { physics: 3, chemistry: 2, maths: 1 },
    wrong: { physics: 0, chemistry: 1, maths: 0 },
    notAnswered: { physics: 1, chemistry: 0, maths: 0 },
    subjects: {
      correct: { physics: 3, chemistry: 2, maths: 1 },
      wrong: { physics: 0, chemistry: 1, maths: 0 },
      notAnswered: { physics: 1, chemistry: 0, maths: 0 },
    },
  };
  const data = payload({
    subjects: [
      { key: 'physics', label: 'Physics' },
      { key: 'chemistry', label: 'Chemistry' },
      { key: 'maths', label: 'Maths' },
    ],
    questionTypeMatrix: [row],
  });
  const keys = collectAnalyticsSubjectKeys(data);

  assert.equal(sumMatrixStatusCounts(row, 'correct'), 6);
  assert.equal(formatMatrixSubjectBreakdown(row, 'correct', keys), 'Phy 3 · Chem 2 · Math 1');
  assert.deepEqual(
    resolveAnalyticsSubjects(data).map((subject) => subject.label),
    ['Physics', 'Chemistry', 'Maths']
  );
});

test('IIT-only payload counts *_iit keys and does not fall back to empty PCM totals', () => {
  const legacyIitRow = pcmRow('MCQ', {
    physics_iit: 4,
    chemistry_iit: 2,
    maths_iit: 1,
  });
  const modernIitRow: QuestionTypeMatrixRow = {
    type: 'MCQ',
    correct: { physics: 0, chemistry: 0, maths: 0 },
    wrong: { physics: 0, chemistry: 0, maths: 0 },
    notAnswered: { physics: 0, chemistry: 0, maths: 0 },
    subjects: {
      correct: { physics_iit: 4, chemistry_iit: 2, maths_iit: 1 },
      wrong: { physics_iit: 1, chemistry_iit: 0, maths_iit: 0 },
      notAnswered: { physics_iit: 0, chemistry_iit: 1, maths_iit: 1 },
    },
  };

  assert.equal(sumMatrixStatusCounts(legacyIitRow, 'correct'), 7);
  assert.equal(sumMatrixStatusCounts(modernIitRow, 'correct'), 7);
  assert.deepEqual(getMatrixStatusCounts(modernIitRow, 'correct'), {
    physics_iit: 4,
    chemistry_iit: 2,
    maths_iit: 1,
  });

  const keys = collectAnalyticsSubjectKeys(
    payload({
      subjects: [
        { key: 'physics_iit', label: 'IIT Physics' },
        { key: 'chemistry_iit', label: 'IIT Chemistry' },
        { key: 'maths_iit', label: 'IIT Maths' },
      ],
      questionTypeMatrix: [modernIitRow],
    })
  );
  assert.deepEqual(keys, ['physics_iit', 'chemistry_iit', 'maths_iit']);
  assert.equal(
    formatMatrixSubjectBreakdown(modernIitRow, 'correct', keys),
    'IIT Phy 4 · IIT Chem 2 · IIT Math 1'
  );
});

test('mixed CBSE and IIT exams keep physics and physics_iit as separate counts', () => {
  const row: QuestionTypeMatrixRow = {
    type: 'MCQ',
    correct: { physics: 2, chemistry: 0, maths: 0 },
    wrong: { physics: 0, chemistry: 0, maths: 0 },
    notAnswered: { physics: 0, chemistry: 0, maths: 0 },
    subjects: {
      correct: { physics: 2, physics_iit: 3, chemistry: 1, chemistry_iit: 2 },
      wrong: { physics: 1, physics_iit: 0 },
      notAnswered: { maths: 1, maths_iit: 1 },
    },
  };
  const data = payload({
    subjects: [
      { key: 'physics', label: 'Physics' },
      { key: 'chemistry', label: 'Chemistry' },
      { key: 'maths', label: 'Maths' },
      { key: 'physics_iit', label: 'IIT Physics' },
      { key: 'chemistry_iit', label: 'IIT Chemistry' },
      { key: 'maths_iit', label: 'IIT Maths' },
    ],
    questionTypeMatrix: [row],
    chapterWeakness: [
      {
        chapter: 'Laws of Motion',
        subject: 'physics',
        accuracy: 50,
        correct: 1,
        errors: 1,
        notAnswered: 0,
      },
      {
        chapter: 'Laws of Motion',
        subject: 'physics_iit',
        accuracy: 80,
        correct: 4,
        errors: 1,
        notAnswered: 0,
      },
    ],
    visuals: {
      ...emptyVisuals,
      chapterHeatmap: [
        { chapter: 'Laws of Motion', subject: 'physics', accuracy: 50 },
        { chapter: 'Laws of Motion', subject: 'physics_iit', accuracy: 80 },
      ],
    },
  });
  const keys = collectAnalyticsSubjectKeys(data);
  const chapters = labelChapterRows(data.chapterWeakness, data.subjects);
  const heatmap = labelChapterRows(data.visuals.chapterHeatmap, data.subjects);

  assert.equal(sumMatrixStatusCounts(row, 'correct'), 8);
  assert.equal(
    formatMatrixSubjectBreakdown(row, 'correct', keys),
    'Phy 2 · Chem 1 · Math 0 · IIT Phy 3 · IIT Chem 2 · IIT Math 0'
  );
  assert.deepEqual(
    chapters.map((chapter) => [chapter.subjectLabel, chapter.chapter, chapter.chapterKey]),
    [
      ['Physics', 'Laws of Motion', 'physics::Laws of Motion'],
      ['IIT Physics', 'Laws of Motion', 'physics_iit::Laws of Motion'],
    ]
  );
  assert.deepEqual(
    heatmap.map((chapter) => chapter.subjectLabel),
    ['Physics', 'IIT Physics']
  );
});

test('science, biology, english and social payloads use non-PCM labels and totals', () => {
  const row: QuestionTypeMatrixRow = {
    type: 'MCQ',
    correct: { science: 5, english: 3, social: 2, biology: 4 },
    wrong: { science: 1, english: 0, social: 1, biology: 0 },
    notAnswered: { science: 0, english: 1, social: 0, biology: 1 },
    subjects: {
      correct: { science: 5, english: 3, social: 2, biology: 4 },
      wrong: { science: 1, english: 0, social: 1, biology: 0 },
      notAnswered: { science: 0, english: 1, social: 0, biology: 1 },
    },
  };
  const data = payload({
    subjects: [
      { key: 'science', label: 'Science' },
      { key: 'english', label: 'English' },
      { key: 'social', label: 'Social Science' },
      { key: 'biology', label: 'Biology' },
    ],
    questionTypeMatrix: [row],
    timeEfficiency: {
      ...emptyTimeEfficiency,
      avgTimePerSubject: [
        { subject: 'science', avgTime: 40, accuracy: 70, totalQuestions: 6 },
        { subject: 'social', avgTime: 55, accuracy: 60, totalQuestions: 3 },
      ],
      slowestSubject: 'social',
      fastestSubject: 'science',
    },
    visuals: {
      ...emptyVisuals,
      subjectPerformanceBars: [
        { subject: 'biology', accuracy: 80, avgTime: 42 },
        { subject: 'english', accuracy: 75, avgTime: 38 },
      ],
      timeVsAccuracy: [{ subject: 'computer', avgTime: 33, accuracy: 90 }],
    },
  });
  const keys = collectAnalyticsSubjectKeys(data);

  assert.equal(sumMatrixStatusCounts(row, 'correct'), 14);
  assert.deepEqual(keys, ['biology', 'computer', 'english', 'science', 'social']);
  assert.equal(
    formatMatrixSubjectBreakdown(row, 'correct', keys),
    'Bio 4 · Comp 0 · Eng 3 · Sci 5 · Soc 2'
  );
  assert.equal(subjectDisplayLabel(data.timeEfficiency.slowestSubject), 'Social Science');
  assert.equal(subjectDisplayLabel(data.timeEfficiency.fastestSubject), 'Science');
  assert.deepEqual(
    labelSubjectSeries(data.visuals.subjectPerformanceBars).map((row) => row.subjectLabel),
    ['Biology', 'English']
  );
  assert.equal(labelSubjectSeries(data.visuals.timeVsAccuracy)[0].subjectLabel, 'Computer Science');
});

test('unknown subject counts stay on unknown and are included in totals', () => {
  const row: QuestionTypeMatrixRow = {
    type: 'MCQ',
    correct: { physics: 1, maths: 0, unknown: 2 },
    wrong: { unknown: 1 },
    notAnswered: {},
    subjects: {
      correct: { physics: 1, unknown: 2 },
      wrong: { unknown: 1 },
      notAnswered: {},
    },
  };
  const keys = collectAnalyticsSubjectKeys(payload({ questionTypeMatrix: [row] }));

  assert.equal(sumMatrixStatusCounts(row, 'correct'), 3);
  assert.equal(getMatrixStatusCounts(row, 'correct').maths, undefined);
  assert.equal(getMatrixStatusCounts(row, 'correct').unknown, 2);
  assert.deepEqual(keys, ['physics', 'unknown']);
  assert.equal(formatMatrixSubjectBreakdown(row, 'correct', keys), 'Phy 1 · Unk 2');
});

test('empty matrix yields no subjects, zero totals and an empty breakdown', () => {
  const data = payload({ questionTypeMatrix: [] });
  assert.deepEqual(collectAnalyticsSubjectKeys(data), []);
  assert.deepEqual(resolveAnalyticsSubjects(data), []);
  assert.equal(sumMatrixStatusCounts(undefined, 'correct'), 0);
  assert.equal(formatMatrixSubjectBreakdown(undefined, 'correct', []), '');
  assert.deepEqual(labelChapterRows([]), []);
});
