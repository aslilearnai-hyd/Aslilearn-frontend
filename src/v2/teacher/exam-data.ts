import { useData } from '../data/api';
import type { Exam } from '../shared/exam';
import type { ClassRow } from './rules';

export type TeacherExam = Exam & { classNumber?: string; assignedClasses?: string[]; studentsAttempted: number };
const only = (cls?: ClassRow) => (cls ? `?${new URLSearchParams({ classNumber: cls.classNumber, ...(cls.section && { section: cls.section }) })}` : '');

/** The exams of the own classes. `on` false: without a class the server would send those of the whole school. */
export const useExams = (cls: ClassRow | undefined, on: boolean) =>
  useData<{ exams: TeacherExam[] }>(`/api/teacher/exams${only(cls)}`, { enabled: on });
export const analyticsOf = (id: string) => `/api/teacher/exams/${id}/question-analytics`;
