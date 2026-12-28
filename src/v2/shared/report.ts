import { parseISO } from 'date-fns';
import { formatMarksPair } from '@/lib/format-marks';
import { teacherActivityTiles, teacherAiTiles, teacherSchoolTiles, type WeeklyReportTile } from '@/lib/weekly-report-metrics';
import { dayWords } from '../lib/dates';

type Marks = { avg?: { obtained?: number; total?: number }; best?: { obtained?: number; total?: number } } | null;
type Test = { title?: string; percentage?: number; obtainedMarks?: number; totalMarks?: number; maxMarks?: number | null; rank?: number | null; completedAt?: string | null };
export type Digest = {
  title?: string; summary?: string; highlights?: string[];
  metrics?: Record<string, unknown> & { exams?: Test[]; omrResults?: Test[]; examMarks?: Marks; omrMarks?: Marks; toolsUsed?: { name?: string; count?: number }[]; topSubjectsDetailed?: { subject?: string; sessions?: number; pct?: number }[] };
};
export type Group = { title: string; tiles: WeeklyReportTile[] };

/** Every number of the weekly report, in groups. The numbers are those of the PDF, in easier words. The hints that speak to the student ("exams you took") are only for the student. */
export function reportGroups(m: NonNullable<Digest['metrics']>, role: 'student' | 'teacher', own = true): Group[] {
  if (role === 'teacher') return [
    { title: 'Your activity', tiles: teacherActivityTiles(m) },
    { title: 'Teaching with AI', tiles: teacherAiTiles(m) },
    { title: 'Your school', tiles: teacherSchoolTiles(m) },
  ];
  const n = (key: string) => Number(m[key]) || 0;
  const tile = (label: string, value: string | number, hint: string): WeeklyReportTile => ({ label, value: String(value), hint }), me = (hint: string) => (own ? hint : '');
  const only = (some: boolean, text: string) => (some ? text : 'None yet');
  const day = (value: unknown) => dayWords(value ? parseISO(String(value)) : null, 'None yet');
  const top = m.mostUsedSubject as { subject?: string; sessions?: number } | null | undefined;
  return [
    { title: 'Study time', tiles: [
      tile(own ? 'Logins this week' : 'Logins', n('loginCount'), me('Days you opened the app')),
      tile('Learning sessions', n('sessions'), me('Times you started studying')),
      tile('Total time', String(m.totalTimeLabel || `${n('minutes')} min`), me('Time spent learning this week')),
      tile('Average session', only(n('avgSessionMinutes') > 0, `${n('avgSessionMinutes')} min`), me('Typical length of a session')),
      tile('Last active', day(m.lastActiveDate), me('Your most recent visit')),
      tile('Started on', day(m.activationDate), me('When you started learning')),
    ] },
    { title: 'Learning', tiles: [
      tile('Topics practised', n('topicsPractised'), me('Different topics you studied')),
      tile('Repeated topics', n('topicsRepeated'), me('Topics you revised again')),
      tile('Time for revision', `${n('repeatPracticePct')}%`, me('Share of study spent revising')),
      tile('Most used subject', top?.subject || 'None yet', `${Number(top?.sessions) || 0} sessions`),
      tile('Videos watched', n('videosWatched'), String(m.videoWatchTimeLabel || me('Lesson videos you watched'))),
      tile('Chapters updated', n('chaptersCompleted'), me('Chapters you progressed in')),
      tile('Current streak', `${n('streak')} days`, me('Days in a row you studied')),
      tile('Mastery', `${n('masteryPct')}%`, me('How well you know the topics')),
      tile('Homework handed in', n('homeworkSubmissions'), me('Work you turned in')),
    ] },
    { title: 'Practice and AI', tiles: [
      tile('AI uses', n('aiExplanations'), `Vidya ${n('aiDoubts')}, tools ${n('aiToolUses')}`),
      tile('Practice and quizzes', n('practiceAttempts') + n('iqAttempts'), me('Sets you tried')),
      tile('Accuracy', only(n('practiceAttempts') > 0, `${n('practiceAccuracy')}%`), me('Right answers in practice')),
    ] },
    { title: 'Exams', tiles: [
      tile('Exams written', n('examAttempts'), me('Exams you took this week')),
      tile('Average score', only(n('examAttempts') > 0, formatMarksPair(m.examMarks?.avg) ?? `${n('avgExamPct')}%`), me('Over all your exams')),
      tile('Best score', only(n('examAttempts') > 0, formatMarksPair(m.examMarks?.best) ?? `${n('bestExamPct')}%`), me('Your top exam result')),
    ] },
    { title: 'Offline results', tiles: [
      tile('Offline tests', n('omrAttempts'), me('Paper tests marked this week')),
      tile('Average score', only(n('omrAttempts') > 0, formatMarksPair(m.omrMarks?.avg) ?? `${n('omrAvgPct')}%`), me('Over all offline tests')),
      tile('Best score', only(n('omrAttempts') > 0, formatMarksPair(m.omrMarks?.best) ?? `${n('omrBestPct')}%`), me('Your top offline result')),
    ] },
  ];
}
