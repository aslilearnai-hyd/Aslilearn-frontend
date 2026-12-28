// ---- exams: the numbers of some schools put together ----
type Spread = Record<string, { range: string; count: number; percentage: number }>;
type Sums = { totalExams: number; totalScore: number; averageScore: number };
export type BySubject = Sums & { subject: string; highestScore: number; lowestScore: number };
export type ByMonth = Sums & { month: string };
export type Best = { studentId: string; studentName: string; studentEmail: string; adminId: string; totalExams: number; averageScore: number; highestScore: number };
export type Office = { adminId: string; adminName: string; adminEmail: string; effectiveBoard?: string; state?: string; topScorers: Best[]; performanceDistribution: Spread; performanceTrends: ByMonth[]; subjectAnalysis: BySubject[]; uniqueStudents: number; totalAttempts: number; averageScore: number };
export type AllExams = { totalExams: number; totalExamResults: number; overallAverageScore: number; difficultyAnalysis: Record<string, number>; trendsAnalysis: { improving: number; declining: number; stable: number; totalStudents: number }; passThreshold: number };
const add = <T extends Sums>(rows: T[], key: (row: T) => string, join: (a: T, b: T) => T = (a) => a): T[] => {
  const all = new Map<string, T>();
  for (const r of rows) { const old = all.get(key(r)); all.set(key(r), old ? { ...join(old, r), totalExams: old.totalExams + r.totalExams, totalScore: old.totalScore + r.totalScore } : r); }
  return [...all.values()].map((r) => ({ ...r, averageScore: r.totalExams ? r.totalScore / r.totalExams : 0 }));
};
/** The server counts for each school. Every sum here is exact, because sums and counts are added, never averages. */
export function together(rows: Office[]) {
  const results = rows.reduce((n, r) => n + r.totalAttempts, 0), names = Object.keys(rows[0]?.performanceDistribution ?? {});
  return {
    results, students: rows.reduce((n, r) => n + r.uniqueStudents, 0), average: results ? rows.reduce((n, r) => n + r.averageScore * r.totalAttempts, 0) / results : 0,
    spread: names.map((k) => { const count = rows.reduce((n, r) => n + (r.performanceDistribution[k]?.count ?? 0), 0); return { range: rows[0].performanceDistribution[k].range.replace('-', ' to '), count, share: results ? (count / results) * 100 : 0 }; }),
    subjects: add(rows.flatMap((r) => r.subjectAnalysis), (s) => s.subject.toLowerCase(), (a, b) => ({ ...a, highestScore: Math.max(a.highestScore, b.highestScore), lowestScore: Math.min(a.lowestScore, b.lowestScore) })).sort((a, b) => b.averageScore - a.averageScore),
    months: add(rows.flatMap((r) => r.performanceTrends), (m) => m.month).sort((a, b) => a.month.localeCompare(b.month)),
    best: rows.flatMap((r) => r.topScorers).sort((a, b) => b.averageScore - a.averageScore).slice(0, 10),
  };
}
/** Schools to look after: below 60 on average, as in the old app. A school without results is not a weak school. */
export const weak = (rows: Office[]) => rows.filter((r) => r.totalAttempts > 0 && r.averageScore < 60).sort((a, b) => a.averageScore - b.averageScore);

// ---- the log ----
export type LogLine = { _id: string; at: string; action: string; summary: string; method: string; path: string; statusCode: number | null; ip?: string; actor?: { role?: string | null; email?: string | null; name?: string | null }; target?: { label?: string | null; email?: string | null }; meta?: { bodyKeys?: string[]; durationMs?: number }; source?: string };
const DID: Record<string, string> = { GET: 'Looked at', POST: 'Sent', PUT: 'Changed', PATCH: 'Changed', DELETE: 'Deleted' };
const NAMES: Record<string, string> = { admins: 'schools', 'ai-tool-generations': 'texts written by AI', 'ai-tool-topics': 'chapters for the AI', 'impact-reports': 'school reports', 'audit-logs': 'the log', 'offline-results': 'tests on paper', 'iq-rank-questions': 'quiz questions', me: 'the own account' };
/** What happened, in words. The server writes a sentence of its own only for a few things; for the rest it keeps the address. */
export function inWords(l: Pick<LogLine, 'summary' | 'method' | 'path' | 'source'>): string {
  if (l.source === 'handler' && l.summary && !/^[A-Z]+ \/api/.test(l.summary)) return l.summary;
  const parts = l.path.replace(/^\/api\//, '').split('/').filter((p) => p && !/^[\da-f]{24}$|^\d+$|^[\da-f-]{36}$/i.test(p)), rest = parts.length > 1 && /^(super-admin|admin|teacher|student|auth|ai)$/.test(parts[0]) ? parts.slice(1) : parts;
  return `${DID[l.method] ?? l.method}: ${rest.map((p) => NAMES[p] ?? decodeURIComponent(p).replace(/-/g, ' ')).join(', ') || 'the app'}`;
}
export const WHO: Record<string, string> = { 'super-admin': 'Platform admin', admin: 'School office', teacher: 'Teacher', student: 'Student' };
export function outcome(code: number | null): { words: string; tone: 'ok' | 'warn' | 'bad' } {
  return !code || code < 400 ? { words: 'Worked', tone: 'ok' } : code === 401 || code === 403 ? { words: 'Not allowed', tone: 'warn' } : code < 500 ? { words: 'Refused', tone: 'warn' } : { words: 'Error', tone: 'bad' };
}
