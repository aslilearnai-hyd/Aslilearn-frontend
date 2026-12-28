import type { User } from '../data/session';

/** Colour set of the page (styles/tokens.css). A school student who pays alone still belongs to the school. */
export const portalColours = (u: Pick<User, 'role' | 'isIndividualAccount'>) =>
  (u.isIndividualAccount && (u.role === 'student' || u.role === 'teacher') ? `own-${u.role}` : u.role);
