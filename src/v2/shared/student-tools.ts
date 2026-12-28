import type { ThingName } from '../kit/Thing';

export type Tool = { id: string; name: string; /** Its name in the old screens. */ old?: string; text: string; picture: ThingName; more?: ('count' | 'time' | 'level' | 'mixed' | 'twenty')[] };

/** The tools of a student. Every one of the old screens is here, except Key points: the server has no answers for it. */
export const TOOLS: Tool[] = [
  { id: 'concept-breakdown-explainer', name: 'Concept Explorer', old: 'Concept Breakdown Explainer', text: 'One idea in simple words, step by step', picture: 'bulb' },
  { id: 'my-study-decks', name: 'Quick Recall', old: 'My Study Decks', text: 'Cards to turn over and learn by heart', picture: 'books' },
  { id: 'chapter-summary-creator', name: 'My Revision Notes', old: 'Chapter Summary Creator', text: 'A chapter in short, ready to revise', picture: 'notebook' },
  { id: 'smart-qa-practice-generator', name: 'Practice Arena', old: 'Smart Q&A Practice Generator', text: 'Questions with the answer at once', picture: 'practice', more: ['level'] },
  { id: 'mock-test-builder', name: 'Mock Test', old: 'Mock Test Builder', text: 'A test with the answers at the end', picture: 'practice', more: ['count', 'time', 'mixed'] },
  { id: 'study-schedule-maker', name: 'Smart Study Coach', old: 'Study Schedule Maker', text: 'A plan for the next days', picture: 'calendar' },
  { id: 'smart-study-guide-generator', name: 'Smart Study Guide', text: 'Ideas, words, rules and tips of a chapter', picture: 'learn' },
  { id: 'project-idea-lab', name: 'Project Idea Lab', text: 'Something to build or try at home', picture: 'bulb' },
  { id: 'reading-practice-room', name: 'Reading Practice Room', text: 'A text to read, with questions', picture: 'books' },
];
