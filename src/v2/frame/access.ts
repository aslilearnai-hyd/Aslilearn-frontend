import type { User } from '../data/session';
import type { Page, Role } from '../pages';

/** Can this person open this page? No feature list from the backend means nothing is switched off. */
export function open(page: Pick<Page, 'feature' | 'school'>, user: Pick<User, 'portalFeatures' | 'isIndividualAccount' | 'vidyaEnabled'>): boolean {
  if (page.school && user.isIndividualAccount) return false; // people without a school have no timetable, offline results and so on
  if (page.feature === 'Vidya AI' && user.vidyaEnabled === false) return false;
  if (!page.feature || user.isIndividualAccount || !user.portalFeatures?.length) return true;
  return [page.feature].flat().some((f) => user.portalFeatures!.includes(f));
}

export const ROLE_NAME: Record<Role, string> = { student: 'Student', teacher: 'Teacher', admin: 'School admin', 'super-admin': 'Platform admin' };
