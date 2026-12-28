import type { ThingName } from '../kit/Thing';

export type Totals = { totalStudents: number; totalTeachers: number; totalAdmins: number; exams: number; examResults: number; passRate: number; averageScore: number; passThreshold?: number; activeStudents: number; activeStudentsPercentage: number; avgExamsPerStudent: string | number; contentVolume: number };
export type Tip = { title: string; text: string; number: string; picture: ThingName; path?: string; action?: string };

/** What the numbers ask for. The limits are those of the old overview. */
export function tips(t: Totals): Tip[] {
  const all: (Tip | false)[] = [
    t.totalStudents > 0 && t.activeStudentsPercentage < 60 && { title: 'Bring more students back', text: 'Look which classes are quiet, and ask the school offices to plan a lesson or a quiz with them.', number: `${Math.round(t.activeStudentsPercentage)}% active`, picture: 'people', path: '/super-admin/impact', action: 'Open the reports of the schools' },
    t.examResults > 0 && t.passRate < 70 && { title: 'Help with weak exam topics', text: 'The analytics show the subjects with the most wrong answers. Give practice for those.', number: `${Math.round(t.passRate)}% passed`, picture: 'practice', path: '/super-admin/analytics', action: 'Open the analytics' },
    t.contentVolume < Math.max(20, Math.ceil(t.totalStudents / 5)) && { title: 'Add more to learn', text: 'Some classes have little content. Add books, videos or notes for them.', number: `${t.contentVolume} items`, picture: 'books', path: '/super-admin/content', action: 'Open the content' },
  ];
  const found = all.filter((x): x is Tip => Boolean(x));
  return found.length ? found : [{ title: 'The numbers look good', text: 'Nothing is urgent. Keep an eye on the exams and on how many students come.', number: `${Math.round(t.activeStudentsPercentage)}% active`, picture: 'trophy' }];
}

/** The old portal was one page; what stood after the # is a page of its own now. Kept bookmarks still arrive. */
const OLD: Record<string, string> = {
  admins: 'schools', 'add-admin': 'schools/new', board: 'board', calendar: 'calendar', products: 'products', subscriptions: 'subscriptions', 'trial-members': 'trial-members',
  subjects: 'content', 'subjects-and-content': 'content', content: 'content', courses: 'content', 'edu-ott-live': 'live', exams: 'exams', 'offline-results': 'offline-results', 'iq-rank-boost': 'quizzes',
  'vidya-ai': 'vidya', 'ai-tool-generations': 'ai-data', 'ai-tool-duplicates': 'ai-data?show=twice', 'ai-tool-topics': 'ai-topics', 'ai-generator': 'ai-generator', 'book-knowledge-base': 'books', 'book-based-generator': 'ai-generator?from=book',
  analytics: 'analytics', 'ai-analytics': 'analytics/exams', 'board-comparison': 'analytics/boards', 'impact-reports': 'impact', 'student-details': 'analytics/students', 'audit-logs': 'audit', settings: 'settings',
};
export const newAddress = (hash: string) => { const at = OLD[hash.replace(/^#/, '')]; return at && `/super-admin/${at}`; };

export type Usage = { periodLabel?: string; teachersLoggedIn: number; teachersIssued: number; studentsAccessed: number; studentsIssued: number; sessions: number; minutesSpent: number };
