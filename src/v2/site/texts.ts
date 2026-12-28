import type { PicName } from './Pic';
import type { ScreenName } from './Window';

/** The words of the home page, from the old home page and its new design. */
export const FACTS: [PicName, string, string][] = [
  ['people', '13,000+', 'Active Students'], ['board', '500+', 'Expert Educators'], ['school', '75+', 'Partner Schools'], ['trophy', '95%', 'Success Rate'],
];

export const TOOLS: [ScreenName, string, string][] = [
  ['path', 'Adaptive Learning', 'AI adapts to each student’s pace and understanding. Ensures no student is left behind.'],
  ['test', 'Smart Assessments', 'Auto-generate tests, instant grading & insights. Saves teachers hours every week.'],
  ['video', 'Interactive Content', 'Engaging multimedia lessons aligned to curriculum. Keeps students genuinely engaged.'],
  ['chart', 'Learning Analytics', 'Real-time dashboards for students, teachers & admins. Gives school leadership measurable outcomes.'],
  ['talk', 'Communication Hub', 'Seamless communication between teachers, students & parents in one place.'],
  ['books', 'Resource Library', 'Curated digital resources across subjects & grades. One place for every teacher to find quality material.'],
];

export const WHO: [ScreenName, string, string[]][] = [
  ['student', 'For Students', ['Personalised learning paths', 'AI-assisted concept clarity', 'Track progress & goals', 'Build confidence & skills']],
  ['teacher', 'For Teachers', ['AI lesson & worksheet studio', 'Faster planning and grading', 'Classroom-ready structured output',
    'Clear visibility into class gaps']],
  ['chart', 'For Management', ['Monitor institutional growth', 'Real-time performance dashboard', 'Measure academic excellence',
    'Drive continuous improvement']],
];

export const STEPS: [PicName, string, string][] = [
  ['idcard', 'Create Account', 'Sign up as a school, teacher or admin in just a few minutes.'],
  ['switch', 'Choose Your Path', 'Select your board, classes & subjects. AI creates your custom learning path.'],
  ['book', 'Learn & Practice', 'Access videos, notes, tests & AI Tutor. Practice & get smarter every day.'],
  ['chart', 'Track Progress', 'Monitor performance with smart analytics & achieve your goals faster.'],
];

export const QUOTES = [
  ['Dr. Neha Sharma', 'Principal',
    'AsliLearn finally gives us a walkthrough that principals can follow on Zoom — AI tools look classroom-ready, not cluttered.'],
  ['Mr. Amit Verma', 'Vice Principal', 'Teachers generate worksheets that feel like premium reports. Students engage because the structure is clear.'],
  ['Ms. Kavitha Rao', 'Academic Coordinator', 'Analytics after mocks tell us where to intervene. Weak chapters and pacing issues are no longer guesswork.'],
];

export const SCHOOLS = [
  ['DPS', 'Delhi Public School – Amaravati'], ['AHPS', 'Academic Heights Public School'], ['GCV', 'GMR Chinmaya Vidyalaya'], ['IPS',
    'IPS International Group of Schools'],
  ['PPHS', 'Pallavi Progressive High School'], ['PIIS', 'Pearls Infinity International School'], ['MVR', 'MVR Montessori EM Digital School'], ['+',
    '& Many More'],
];

export const STUDENT_PLAN = ['Access to all videos & notes', 'AI Tutor — 10 queries/day', 'Practice exams matched to your class',
  'IIT tools tied to Asli Prep Alpha / Beta / Gamma',
  'Progress reports & analytics', 'Community access'];
export const TEACHER_PLAN = ['Unlimited AI Tutor access', 'All teaching resources', 'AI grading & assessments', 'Advanced analytics', 'Priority support'];

export const QUESTIONS = [
  ['Who is AsliLearn AI for?',
    'Schools, teachers, and students across CBSE and IIT/NEET pathways, plus individual teachers and learners who want a personal AI study workspace.'],
  ['Is there a free trial?', 'Yes. Students and teachers can start a 7-day free trial to explore AI tools, practice, and analytics before subscribing.'],
  ['What boards and subjects are covered?',
    'CBSE and IIT/NEET pathways with subject, topic, and sub-topic trees managed centrally. Content is aligned for classroom and competitive prep.'],
  ['Do you offer institutional plans?',
    'Yes. Custom school plans cover admin console, EduOTT, exams, and rollout support. Book a demo and we’ll tailor access for your campus.'],
  ['Can it be demoed on Teams or Zoom?',
    'The UI is designed for screen share: large type, clear hierarchy, and high-contrast panels that stay readable on projectors and remote calls.'],
];
