import { BOOK_BASED_TEACHER_TOOLS } from '@/lib/book-based-tools';
import { TOOLS } from './student-tools';

/** All AI tools with the names their users see. The last two can no longer be chosen, but old texts of them are left. */
export const STUDENT_TOOLS = TOOLS.map((t) => ({ id: t.id, name: t.name, text: t.text })), TEACHER_TOOLS = BOOK_BASED_TEACHER_TOOLS.map((t) => ({ id: t.id as string, name: t.name, text: t.description }));
const NAMES = new Map([...STUDENT_TOOLS, ...TEACHER_TOOLS, { id: 'quick-assignment-builder', name: 'Quick Assignment Builder' }, { id: 'key-points-formula-extractor', name: 'Key Points Extractor' }].map((t) => [t.id, t.name]));
export const toolName = (id: string) => NAMES.get(id) ?? (id ? id.charAt(0).toUpperCase() + id.slice(1).replace(/-/g, ' ') : 'Unknown tool');
export const isForStudents = (id: string) => STUDENT_TOOLS.some((t) => t.id === id);
/** The numbers of the server carry the old name written out: "Smart Q&A Practice Generator". */
export const toolNamed = (label = '') => NAMES.get(label.toLowerCase().replace(/&/g, '').trim().replace(/[^a-z0-9]+/g, '-')) ?? label;
