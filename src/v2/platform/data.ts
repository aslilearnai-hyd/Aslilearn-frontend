import { useMemo } from 'react';
import type { SchoolRoleAccessState } from '@/lib/school-role-access';
import { useData } from '../data/api';
import { useSave } from '../data/save';

export const SCHOOLS = '/api/super-admin/admins';

export type BoardRow = { _id: string; code: string; name: string; description?: string; kind?: 'curriculum' | 'state' | 'iit'; product?: string; isActive?: boolean };
export type Product = { id: string; code: string; label: string; product?: string; description?: string; isActive?: boolean; isBuiltIn?: boolean; sortOrder?: number };
type Address = { doorNo?: string; street?: string; area?: string; city?: string; district?: string; state?: string; medium?: string; classesFrom?: string; classesTo?: string; totalStrength?: string; schoolType?: string };
/** A school as the server lists it: the account of its administrator, with the school around it. */
export type School = {
  id: string; schoolId?: string; name: string; email: string; board?: string; curriculumBoard?: string; schoolName?: string; schoolLogo?: string; contactPerson?: string; phone?: string; secondaryContactPerson?: string; secondaryContactPhone?: string;
  place?: string; pin?: string; state?: string; schoolDetails?: Address; status?: string; joinDate?: string; isAsliPrepExclusive?: boolean; iitCategories?: string[]; iitCategoriesByClass?: Record<string, string[]>;
  permissions?: string[]; teacherPermissions?: string[]; studentPermissions?: string[]; licensedStudents?: number; licensedTeachers?: number; accountSeatsNotes?: string;
  studentBillingEnabled?: boolean; studentPaymentMode?: 'online' | 'offline' | 'both'; studentAnnualPriceInr?: number; studentTrialDays?: number;
  stats?: { students?: number; teachers?: number };
} & Partial<Record<`vidya${string}`, unknown>>;
export type Access = SchoolRoleAccessState;

export const HUB = 'ASLI_EXCLUSIVE_SCHOOLS';
/** The server can keep questions and quizzes only for these boards, not for one that the office made itself. */
export const HOLDS_EXAMS = [HUB, 'IIT', 'CBSE', 'STATE', 'SSC', 'ICSE', 'IB', 'CAMBRIDGE'];
export const nameOf = (s: Pick<School, 'schoolName' | 'name'>) => s.schoolName || s.name || 'School';
export const isActive = (s: Pick<School, 'status'>) => String(s.status ?? '').toLowerCase() === 'active';

export const useSchools = () => useData<School[]>(SCHOOLS);
/** All boards, also those that are switched off. */
export function useBoards() {
  const list = useData<BoardRow[]>('/api/super-admin/boards?all=1'), rows = list.data;
  return {
    ...list,
    /** What a school can follow: not the hub and not IIT, which are products. */
    forSchools: useMemo(() => (rows ?? []).filter((b) => b.isActive !== false && b.code !== HUB && b.kind !== 'iit' && b.code !== 'IIT'), [rows]),
    nameOf: (code?: string) => (code === HUB ? 'Asli Exclusive Schools' : rows?.find((b) => b.code === code)?.name ?? code ?? ''),
  };
}
const PRODUCTS = '/api/super-admin/product-categories';
export const useProducts = (all = false) => useData<Product[]>(PRODUCTS + (all ? '?includeInactive=true' : ''));
export const useSchoolChange = () => useSave<Record<string, unknown> & { id: string }>('PUT', ({ id }) => `${SCHOOLS}/${id}`, [SCHOOLS]);
