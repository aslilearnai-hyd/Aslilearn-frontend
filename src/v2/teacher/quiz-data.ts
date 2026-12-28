import { useData } from '../data/api';
import type { NewQuestion, Quiz } from './quiz-rules';

export const QUIZZES = '/api/teacher/assessments';
/** The quizzes this teacher made. */
export const useQuizzes = () => useData<Quiz[]>(QUIZZES);

/** Questions on their way from a worksheet to a new quiz. They travel with the address, so Back and a reload keep them. */
export type FromTool = { title: string; subject: string; classNumber: string; questions: NewQuestion[] };
