import { isAiToolVisibleForSubjects } from '@/lib/ai-tool-subject-rules';
import type { Tool } from '../shared/student-tools';
import { TEACHER_TOOLS } from '../shared/tool-names';

/** How each tool looks here, and what it asks for besides the chapter. */
const LOOK: Record<string, Pick<Tool, 'text' | 'picture' | 'more'>> = {
  'lesson-planner': { text: 'A whole lesson: goals, steps, questions and homework', picture: 'calendar' },
  'daily-class-plan-maker': { text: 'One day in class, step by step', picture: 'clock' },
  'worksheet-mcq-generator': { text: 'Twenty questions of every kind, with answers', picture: 'paper', more: ['twenty'] },
  'homework-creator': { text: 'Questions and things to do at home', picture: 'notebook', more: ['time'] },
  'exam-question-paper-generator': { text: 'A paper with marks and answers', picture: 'practice', more: ['twenty'] },
  'concept-mastery-helper': { text: 'A hard idea in simple words, with common mistakes', picture: 'bulb' },
  'activity-project-generator': { text: 'Something to do or build together', picture: 'flask' },
  'short-notes-summaries-maker': { text: 'A chapter in short, to hand out', picture: 'learn' },
  'flashcard-generator': { text: 'Cards with questions and answers', picture: 'books' },
  'story-passage-creator': { text: 'A story to read, with questions', picture: 'chat' },
};
export const TOOLS: Tool[] = Object.entries(LOOK).map(([id, look]) => ({ id, name: TEACHER_TOOLS.find((t) => t.id === id)!.name, ...look }));

/** Without subjects every tool is shown, as in the old screens. */
export const toolsFor = (subjects: string[]) => TOOLS.filter((t) => isAiToolVisibleForSubjects(t.id, subjects));
