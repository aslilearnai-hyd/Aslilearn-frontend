import type { Work } from './homework-rules.ts';
import type { Pupil } from './rules.ts';

/** A student as /students/performance gives them. `averagePercentage`: the best try of each exam. */
export type Doing = Pupil & {
  performance: { totalExams: number; averagePercentage: number | null; overallProgress: number; learningProgress: number; dailyAverageWatchTime: number };
};
export type Remark = {
  _id: string; remark: string; isPositive: boolean; createdAt: string; subject?: { name: string } | null;
  studentId: { _id: string; fullName: string } | null; teacherId?: { _id: string; fullName: string } | null;
};

const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
export function numbersOf(rows: Doing[]) {
  const wrote = rows.filter((r) => r.performance.totalExams > 0 && r.performance.averagePercentage !== null),
    here = rows.filter((r) => r.performance.dailyAverageWatchTime > 0);
  return {
    exam: mean(wrote.map((r) => r.performance.averagePercentage!)), wrote: wrote.length, progress: mean(rows.map((r) => r.performance.overallProgress)),
    minutes: mean(here.map((r) => r.performance.dailyAverageWatchTime)), here: here.length,
  };
}

export function handedBy(work: Pick<Work, 'handed' | 'missing'>[], id: string) {
  const handed = work.filter((w) => w.handed.some((h) => h.pupil._id === id)).length;
  return { handed, all: handed + work.filter((w) => w.missing.some((p) => p._id === id)).length };
}

/** What the server makes its tips from (fixed rules, no AI). The names are those it reads. */
export function forTips(scopeLabel: string, rows: Doing[], work: Work[], remarks: Pick<Remark, 'studentId' | 'remark' | 'isPositive'>[]) {
  const n = numbersOf(rows), learning = rows.filter((r) => r.performance.learningProgress > 0), ids = new Set(rows.map((r) => r._id));
  return {
    scopeLabel, studentCount: rows.length, avgExamScore: n.exam ?? 0, studentsWithExams: n.wrote, avgOverallProgress: n.progress ?? 0,
    avgLearningProgress: mean(learning.map((r) => r.performance.learningProgress)) ?? 0, avgDailyUsageMinutes: n.minutes ?? 0, studentsWithUsage: n.here,
    students: rows.map(({ _id, fullName, performance: p }) => {
      const homework = handedBy(work, _id);
      return {
        name: fullName, totalExams: p.totalExams, averagePercentage: p.averagePercentage, overallProgress: p.overallProgress,
          learningProgress: p.learningProgress,
        dailyAverageWatchTime: p.dailyAverageWatchTime, homeworkAssigned: homework.all, homeworkSubmitted: homework.handed,
      };
    }),
    remarksSample: remarks.filter((r) => r.studentId && ids.has(r.studentId._id)).slice(0, 8)
      .map((r) => ({ studentName: r.studentId!.fullName, text: r.remark, isPositive: r.isPositive })),
  };
}
