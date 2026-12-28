import { api } from '../data/api';
import { CLASSES, SUBJECTS, TEACHERS } from './data';
import type { NewTeacher } from './teacher-file-rules';

/** Everything that shows a teacher. */
export const TAUGHT = [TEACHERS, CLASSES, SUBJECTS, '/api/admin/dashboard'];
export const addTeacher = ({ fullName, email, password, phone, department, qualifications, subjects }: NewTeacher) =>
  api<{ data: { id: string } }>(TEACHERS, { method: 'POST', body: { fullName, email, password, phone, department, qualifications, subjects } });
export const removeTeacher = (id: string) => api(`${TEACHERS}/${id}`, { method: 'DELETE' });
