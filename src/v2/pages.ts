import { lazy, type ComponentType } from 'react';
import type { Option } from './kit/Select';

export type Role = 'student' | 'teacher' | 'admin' | 'super-admin';
type Load = () => Promise<{ default: ComponentType }>;

/** `feature`: the name a school can switch off for this role (see lib/school-role-access). With several, one is enough. Home has none: everybody lands there. `tab`: name in the tab bar of its menu item. `bare`: fills the window, without menu and top bar. */
export type Page = { path: string; menu: string; title: string; tab?: string; feature?: string | string[]; school?: true; bare?: true; load: Load };

/** The only list of v2 pages: the router, the menu, the tabs, the search and the switch between old and new all read it. */
export const PAGES: Record<Role, Page[]> = {
  student: [
    { path: '/dashboard', menu: 'home', title: 'Home', load: () => import('./student/Home') },
    { path: '/learning-paths', menu: 'learn', title: 'Learning paths', tab: 'Learning paths', feature: 'Learning Paths', load: () => import('./student/LearningPaths') },
    { path: '/subject/:id', menu: 'learn', title: 'Subject', feature: 'Learning Paths', load: () => import('./student/Subject') },
    { path: '/student/lesson', menu: 'learn', title: 'Lesson', load: () => import('./student/Lesson') },
    { path: '/pdf-reader', menu: 'learn', title: 'Book', bare: true, load: () => import('./student/Book') },
    { path: '/asli-prep-content', menu: 'learn', title: 'Asli Prep', tab: 'Asli Prep', feature: 'Learning Paths', load: () => import('./student/AsliPrep') },
    { path: '/edu-ott', menu: 'learn', title: 'EduOTT videos', tab: 'EduOTT videos', feature: 'Edu OTT', load: () => import('./student/EduOtt') },
    { path: '/student/live', menu: 'learn', title: 'Live classes', tab: 'Live classes', feature: 'Edu OTT', load: () => import('./shared/LiveClasses') },
    { path: '/student-exams', menu: 'practice', title: 'Exams', tab: 'Exams', feature: 'Exams', load: () => import('./student/Exams') },
    { path: '/student/exam', menu: 'practice', title: 'Exam', feature: 'Exams', bare: true, load: () => import('./student/Exam') },
    { path: '/student/exam-result', menu: 'practice', title: 'Exam result', feature: 'Exams', load: () => import('./student/ExamResult') },
    { path: '/iq-rank-boost-subjects', menu: 'practice', title: 'Quizzes', tab: 'Quizzes', feature: 'Quiz', load: () => import('./student/Quizzes') },
    { path: '/iq-rank-boost/quiz/:id', menu: 'practice', title: 'Quiz', feature: 'Quiz', bare: true, load: () => import('./student/Quiz') },
    { path: '/quiz/:id', menu: 'practice', title: 'Quiz', feature: 'Quiz', bare: true, load: () => import('./student/ClassQuiz') },
    { path: '/ai-tools', menu: 'practice', title: 'AI tools', tab: 'AI tools', feature: 'Vidya AI', load: () => import('./student/AiTools') },
    { path: '/student/tools/:toolType', menu: 'practice', title: 'AI tool', feature: 'Vidya AI', load: () => import('./student/AiTool') },
    { path: '/ai-tutor', menu: 'practice', title: 'Vidya AI', tab: 'Vidya AI', feature: 'Vidya AI', load: () => import('./student/AskVidya') },
    { path: '/student/progress', menu: 'progress', title: 'Progress', tab: 'By chapter', load: () => import('./student/Progress') },
    { path: '/student/results', menu: 'progress', title: 'Results', tab: 'Results', load: () => import('./student/Results') },
    { path: '/student/teachers-report', menu: 'progress', title: 'From teachers', tab: 'From teachers', school: true, load: () => import('./student/FromTeachers') },
    { path: '/student/streaks', menu: 'progress', title: 'Streaks', tab: 'Streaks', load: () => import('./student/Streaks') },
    { path: '/profile', menu: 'profile', title: 'Profile', feature: 'Profile', load: () => import('./student/Profile') },
    { path: '/student/homework', menu: 'work', title: 'Homework', tab: 'Homework', school: true, load: () => import('./student/Homework') },
    { path: '/student/timetable', menu: 'work', title: 'Timetable', tab: 'Timetable', feature: 'Timetable', school: true, load: () => import('./student/Timetable') },
    { path: '/student/calendar', menu: 'work', title: 'Calendar', tab: 'Calendar', load: () => import('./student/Calendar') },
  ],
  teacher: [
    { path: '/teacher/dashboard', menu: 'today', title: 'Today', load: () => import('./teacher/Today') },
    { path: '/teacher/classes', menu: 'classes', title: 'Classes', tab: 'Classes', feature: 'My Classes', school: true, load: () => import('./teacher/Classes') },
    { path: '/teacher/classes/:id', menu: 'classes', title: 'Class', feature: 'My Classes', school: true, load: () => import('./teacher/Class') },
    { path: '/teacher/students', menu: 'classes', title: 'Students', tab: 'Students', feature: 'My Students', school: true, load: () => import('./teacher/Students') },
    { path: '/teacher/students/:id', menu: 'classes', title: 'Student', feature: 'My Students', school: true, load: () => import('./teacher/Student') },
    { path: '/teacher/diary', menu: 'classes', title: 'Diary', tab: 'Diary', feature: 'My Classes', school: true, load: () => import('./teacher/Diary') },
    { path: '/teacher/tools', menu: 'teach', title: 'AI tools', tab: 'AI tools', feature: 'Vidya AI', load: () => import('./teacher/Tools') },
    { path: '/teacher/tools/:toolType', menu: 'teach', title: 'AI tool', feature: 'Vidya AI', load: () => import('./teacher/Tool') },
    { path: '/ai-tutor', menu: 'teach', title: 'Vidya AI', tab: 'Vidya AI', feature: 'Vidya AI', load: () => import('./teacher/AskVidya') },
    { path: '/teacher/check-work', menu: 'teach', title: 'Check written work', tab: 'Check work', feature: 'Vidya AI', load: () => import('./teacher/CheckWork') },
    { path: '/teacher/quizzes', menu: 'teach', title: 'Quizzes', tab: 'Quizzes', school: true, load: () => import('./teacher/Quizzes') },
    { path: '/teacher/quizzes/new', menu: 'teach', title: 'New quiz', school: true, load: () => import('./teacher/NewQuiz') },
    { path: '/teacher/quizzes/:id', menu: 'teach', title: 'Quiz', school: true, load: () => import('./teacher/Quiz') },
    { path: '/learning-paths', menu: 'teach', title: 'Learning paths', tab: 'Learning paths', feature: 'Learning Paths', load: () => import('./shared/library/LearningPaths') },
    { path: '/teacher/subject/:id', menu: 'teach', title: 'Subject', feature: 'Learning Paths', load: () => import('./shared/library/Subject') },
    { path: '/teacher/lesson', menu: 'teach', title: 'Lesson', load: () => import('./shared/library/Lesson') },
    { path: '/pdf-reader', menu: 'teach', title: 'Book', bare: true, load: () => import('./shared/library/Book') },
    { path: '/edu-ott', menu: 'teach', title: 'EduOTT videos', tab: 'EduOTT videos', feature: 'Edu OTT', load: () => import('./shared/library/EduOtt') },
    { path: '/teacher/live', menu: 'teach', title: 'Live classes', tab: 'Live classes', feature: 'Edu OTT', school: true, load: () => import('./shared/LiveClasses') },
    { path: '/teacher/homework', menu: 'review', title: 'Homework', tab: 'Homework', feature: 'My Students', school: true, load: () => import('./teacher/Homework') },
    { path: '/teacher/homework/new', menu: 'review', title: 'Give homework', feature: 'My Students', school: true, load: () => import('./teacher/GiveHomework') },
    { path: '/teacher/exams', menu: 'review', title: 'Exams', tab: 'Exams', feature: ['My Students', 'Reports'], school: true, load: () => import('./teacher/Exams') },
    { path: '/teacher/exams/:id', menu: 'review', title: 'Exam', feature: ['My Students', 'Reports'], school: true, load: () => import('./teacher/ExamPage') },
    { path: '/teacher/exams/:id/discuss', menu: 'review', title: 'Exam', feature: ['My Students', 'Reports'], school: true, bare: true, load: () => import('./teacher/BigExam') },
    { path: '/teacher/results', menu: 'review', title: 'Tests on paper', tab: 'Tests on paper', feature: 'Offline Results', school: true, load: () => import('./teacher/Papers') },
    { path: '/teacher/reports', menu: 'reports', title: 'Progress', tab: 'Progress', feature: 'Reports', school: true, load: () => import('./teacher/Progress') },
    { path: '/teacher/my-week', menu: 'reports', title: 'My week', tab: 'My week', feature: 'Reports', school: true, load: () => import('./teacher/MyWeek') },
    { path: '/teacher/calendar', menu: 'calendar', title: 'Calendar', tab: 'Calendar', feature: 'Calendar', school: true, load: () => import('./teacher/Calendar') },
    { path: '/teacher/timetable', menu: 'calendar', title: 'Timetable', tab: 'Timetable', feature: 'Calendar', load: () => import('./teacher/Timetable') },
    { path: '/teacher/settings', menu: 'settings', title: 'Settings', feature: 'Settings', load: () => import('./teacher/Settings') },
  ],
  admin: [
    { path: '/admin/dashboard', menu: 'home', title: 'Home', load: () => import('./school/Home') },
    { path: '/admin/students', menu: 'people', title: 'Students', tab: 'Students', feature: 'User Management', load: () => import('./school/Students') },
    { path: '/admin/students/:id', menu: 'people', title: 'Student', feature: 'User Management', load: () => import('./school/Student') },
    { path: '/admin/students/:id/report', menu: 'people', title: 'Report', feature: 'User Management', load: () => import('./school/StudentReport') },
    { path: '/admin/classes', menu: 'people', title: 'Classes', tab: 'Classes', feature: 'User Management', load: () => import('./school/Classes') },
    { path: '/admin/classes/:id', menu: 'people', title: 'Class', feature: 'User Management', load: () => import('./school/Class') },
    { path: '/admin/teachers', menu: 'people', title: 'Teachers', tab: 'Teachers', feature: 'User Management', load: () => import('./school/Teachers') },
    { path: '/admin/teachers/:id', menu: 'people', title: 'Teacher', feature: 'User Management', load: () => import('./school/Teacher') },
    { path: '/admin/subjects', menu: 'content', title: 'Subjects', tab: 'Subjects', feature: 'Content Management', load: () => import('./school/Subjects') },
    { path: '/learning-paths', menu: 'content', title: 'Learning paths', tab: 'Learning paths', feature: 'Learning Paths', load: () => import('./shared/library/LearningPaths') },
    { path: '/admin/subject/:id', menu: 'content', title: 'Subject', feature: 'Learning Paths', load: () => import('./shared/library/Subject') },
    { path: '/admin/lesson', menu: 'content', title: 'Lesson', load: () => import('./shared/library/Lesson') },
    { path: '/pdf-reader', menu: 'content', title: 'Book', bare: true, load: () => import('./shared/library/Book') },
    { path: '/edu-ott', menu: 'content', title: 'EduOTT videos', tab: 'EduOTT videos', feature: 'Edu OTT', load: () => import('./shared/library/EduOtt') },
    { path: '/admin/live', menu: 'content', title: 'Live classes', tab: 'Live classes', feature: 'Edu OTT', load: () => import('./shared/LiveClasses') },
    { path: '/admin/exams', menu: 'assess', title: 'Exams', tab: 'Exams', feature: 'Exam Management', load: () => import('./school/Exams') },
    { path: '/admin/exams/:id', menu: 'assess', title: 'Exam', feature: 'Exam Management', load: () => import('./school/Exam') },
    { path: '/admin/exams/:id/tries', menu: 'assess', title: 'All tries', feature: 'Exam Management', load: () => import('./school/Tries') },
    { path: '/admin/results', menu: 'assess', title: 'Tests on paper', tab: 'Tests on paper', feature: 'Exam Management', load: () => import('./school/Papers') },
    { path: '/admin/reports', menu: 'reports', title: 'Weekly report', feature: 'Analytics', load: () => import('./school/Reports') },
    { path: '/admin/calendar', menu: 'calendar', title: 'Calendar', tab: 'Calendar', feature: 'School Calendar', load: () => import('./school/Calendar') },
    { path: '/admin/timetable', menu: 'calendar', title: 'Timetables', tab: 'Timetables', feature: 'School Calendar', load: () => import('./school/Timetable') },
    { path: '/ai-tutor', menu: 'content', title: 'Vidya AI', tab: 'Vidya AI', feature: 'Vidya AI', load: () => import('./school/AskVidya') },
    { path: '/admin/settings', menu: 'settings', title: 'Settings', load: () => import('./school/Settings') },
  ],
  'super-admin': [
    { path: '/super-admin/dashboard', menu: 'overview', title: 'Overview', load: () => import('./platform/Overview') },
    { path: '/super-admin/board', menu: 'overview', title: 'Asli Exclusive Schools', load: () => import('./platform/Hub') },
    { path: '/super-admin/schools', menu: 'schools', title: 'Schools', tab: 'Schools', load: () => import('./platform/Schools') },
    { path: '/super-admin/schools/new', menu: 'schools', title: 'New school', load: () => import('./platform/SchoolForm') },
    { path: '/super-admin/schools/:id', menu: 'schools', title: 'School', load: () => import('./platform/School') },
    { path: '/super-admin/schools/:id/edit', menu: 'schools', title: 'School', load: () => import('./platform/SchoolForm') },
    { path: '/super-admin/boards', menu: 'schools', title: 'Boards', tab: 'Boards', load: () => import('./platform/Boards') },
    { path: '/super-admin/products', menu: 'schools', title: 'Products', tab: 'Products', load: () => import('./platform/Products') },
    { path: '/super-admin/trial-members', menu: 'schools', title: 'Trial members', tab: 'Trial members', load: () => import('./platform/TrialMembers') },
    { path: '/super-admin/subscriptions', menu: 'schools', title: 'Payments', tab: 'Payments', load: () => import('./platform/Payments') },
    { path: '/super-admin/orders/new', menu: 'schools', title: 'New order', load: () => import('./platform/Order') },
    { path: '/super-admin/orders/:id', menu: 'schools', title: 'Order', load: () => import('./platform/Order') },
    { path: '/super-admin/calendar', menu: 'schools', title: 'Calendar', tab: 'Calendar', load: () => import('./platform/Calendar') },
    { path: '/super-admin/content', menu: 'content', title: 'Subjects and content', tab: 'Subjects', load: () => import('./platform/Content') },
    { path: '/super-admin/content/:id', menu: 'content', title: 'Subject', load: () => import('./platform/SubjectContent') },
    { path: '/super-admin/live', menu: 'content', title: 'Live lessons', tab: 'Live lessons', load: () => import('./platform/LiveLessons') },
    { path: '/super-admin/exams', menu: 'assess', title: 'Exams', tab: 'Exams', load: () => import('./platform/Exams') },
    { path: '/super-admin/exams/new', menu: 'assess', title: 'New exam', load: () => import('./platform/ExamForm') },
    { path: '/super-admin/exams/:id', menu: 'assess', title: 'Exam', load: () => import('./platform/ExamQuestions') },
    { path: '/super-admin/exams/:id/edit', menu: 'assess', title: 'Exam', load: () => import('./platform/ExamForm') },
    { path: '/super-admin/exams/:id/paper', menu: 'assess', title: 'From a printed paper', load: () => import('./platform/ExamPaper') },
    { path: '/super-admin/quizzes', menu: 'assess', title: 'Quizzes', tab: 'Quizzes', load: () => import('./platform/Quizzes') },
    { path: '/super-admin/quizzes/:id', menu: 'assess', title: 'Quiz', load: () => import('./platform/QuizPage') },
    { path: '/super-admin/offline-results', menu: 'assess', title: 'Tests on paper', tab: 'Tests on paper', load: () => import('./platform/OfflineResults') },
    { path: '/super-admin/vidya', menu: 'ai', title: 'Vidya AI', tab: 'Vidya AI', load: () => import('./platform/Vidya') },
    { path: '/super-admin/ai-topics', menu: 'ai', title: 'Chapters', tab: 'Chapters', load: () => import('./platform/Chapters') },
    { path: '/super-admin/books', menu: 'ai', title: 'Books for the AI', tab: 'Books', load: () => import('./platform/Books') },
    { path: '/super-admin/books/:id', menu: 'ai', title: 'Book', load: () => import('./platform/BookPage') },
    { path: '/super-admin/ai-generator', menu: 'ai', title: 'Let the AI write', tab: 'Write', load: () => import('./platform/Write') },
    { path: '/super-admin/ai-data', menu: 'ai', title: 'Texts written by AI', tab: 'Texts', load: () => import('./platform/Texts') },
    { path: '/super-admin/ai-data/:id', menu: 'ai', title: 'Text', load: () => import('./platform/TextPage') },
    { path: '/super-admin/analytics', menu: 'analytics', title: 'Analytics', tab: 'Overview', load: () => import('./platform/Analytics') },
    { path: '/super-admin/analytics/schools/:id', menu: 'analytics', title: 'School', load: () => import('./platform/SchoolUsage') },
    { path: '/super-admin/impact', menu: 'analytics', title: 'Reports of the schools', tab: 'School reports', load: () => import('./platform/SchoolReports') },
    { path: '/super-admin/impact/:id', menu: 'analytics', title: 'Report', load: () => import('./platform/SchoolReport') },
    { path: '/super-admin/analytics/students', menu: 'analytics', title: 'Students', tab: 'Students', load: () => import('./platform/Students') },
    { path: '/super-admin/analytics/students/:id', menu: 'analytics', title: 'Student', load: () => import('./platform/StudentNumbers') },
    { path: '/super-admin/analytics/own', menu: 'analytics', title: 'Own accounts', tab: 'Own accounts', load: () => import('./platform/OwnAccounts') },
    { path: '/super-admin/analytics/exams', menu: 'analytics', title: 'Exam results', tab: 'Exams', load: () => import('./platform/ExamNumbers') },
    { path: '/super-admin/analytics/boards', menu: 'analytics', title: 'Boards compared', tab: 'Boards', load: () => import('./platform/BoardNumbers') },
    { path: '/super-admin/audit', menu: 'analytics', title: 'Log', tab: 'Log', load: () => import('./platform/Log') },
    { path: '/super-admin/settings', menu: 'settings', title: 'Settings', load: () => import('./platform/Settings') },
  ],
};

/** What a portal adds to the top bar: its own news, and a search that finds more than pages. */
export type FinderProps = { onFound: (more: Option[]) => void };
export const BELLS: Partial<Record<Role, ComponentType>> = { student: lazy(() => import('./student/Bell')) };
export const FINDERS: Partial<Record<Role, ComponentType<FinderProps>>> = { student: lazy(() => import('./student/Finder')) };

export const PUBLIC_PAGES: { path: string; load: Load }[] = [
  { path: '/signin', load: () => import('./auth/Login') },
  { path: '/auth/login', load: () => import('./auth/Login') },
  { path: '/auth/register', load: () => import('./auth/Register') },
];

/** The website, for everybody. */
export const SITE_PAGES: { path: string; load: Load }[] = [
  { path: '/', load: () => import('./site/Home') },
  { path: '/features', load: () => import('./site/Features') },
  { path: '/platform', load: () => import('./site/Platform') },
  { path: '/pricing', load: () => import('./site/Pricing') },
  { path: '/resources', load: () => import('./site/Resources') },
  { path: '/about-us', load: () => import('./site/About') },
  { path: '/faq', load: () => import('./site/Faq') },
  { path: '/book-a-demo', load: () => import('./site/Demo') },
  { path: '/contact', load: () => import('./site/Contact') },
  { path: '/privacy-policy', load: () => import('./site/Policy').then((m) => ({ default: m.Privacy })) },
  { path: '/terms-of-use', load: () => import('./site/Policy').then((m) => ({ default: m.Terms })) },
];

/** The plans. For everybody signed in who pays without a school, in every role: it belongs to no portal and has no menu. */
export const PAY: { path: string; load: Load } = { path: '/auth/subscribe', load: () => import('./pay/Subscribe') };

export const HOME: Record<Role, string> = {
  student: '/dashboard', teacher: '/teacher/dashboard', admin: '/admin/dashboard', 'super-admin': '/super-admin/dashboard',
};

/** '/quiz/:id' fits '/quiz/42'. */
export const fits = (pattern: string, path: string) =>
  new RegExp(`^${pattern.replace(/:[^/]+/g, '[^/]+')}/?$`).test(path);

/** Portals that show the new screens. Set at build time, so a portal can go live or go back alone. */
const LIVE = String(import.meta.env?.VITE_V2_PORTALS ?? '').split(',').map((s) => s.trim());

export function isV2(path: string, role: Role | undefined, live: string[] = LIVE): boolean {
  if (SITE_PAGES.some((p) => fits(p.path, path))) return live.includes('website');
  if (live.includes('login') && PUBLIC_PAGES.some((p) => fits(p.path, path))) return true;
  if (fits(PAY.path, path)) return live.includes('login') || Boolean(role && live.includes(role)); // the new portals send people here
  const inPortal = (r: Role) => live.includes(r) && PAGES[r].some((p) => fits(p.path, path));
  // nobody known yet: the new app asks the server who it is, and shows the new sign-in page
  return role ? inPortal(role) : live.includes('login') && (Object.keys(PAGES) as Role[]).some(inPortal);
}
