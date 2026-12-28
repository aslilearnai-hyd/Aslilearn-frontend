import { api } from '../data/api';
import { USERS } from './data';
import type { Half } from './each';
import type { NewStudent } from './student-file-rules';

const STUDENTS = '/api/admin/students';
export const MOVED = [USERS, '/api/admin/classes', '/api/admin/dashboard'];
/** The class gives the student its subjects as well. */
export const moveTo = (studentId: string, classId: string) => api(`${STUDENTS}/${studentId}/assign-class`, { method: 'POST', body: { classId } });
export const remove = (id: string) => api(`${STUDENTS}/${id}`, { method: 'DELETE' });

/**
 * Two steps on purpose: with a class number the server guesses the class and makes a new one when it does not know the section.
 * So the student comes in without a class and is then put into the one that was chosen.
 */
export async function addStudent({ classId, ...s }: Omit<NewStudent, 'line' | 'className' | 'old'>): Promise<{ id: string } & Partial<Half>> {
  const { fullName, email, password, phone } = s;
  const { data } = await api<{ data: { id: string } }>(STUDENTS, { method: 'POST', body: { fullName, email, password, phone, classNumber: 'Unassigned' } });
  if (!classId) return { id: data.id };
  return moveTo(data.id, classId).then(() => ({ id: data.id }), (e: Error) => ({ id: data.id, but: `Is added, but without a class. ${e.message}` }));
}
