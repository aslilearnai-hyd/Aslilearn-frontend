import { useUser } from '../data/session';
import { fits, PAGES } from '../pages';
import { open } from './access';

/** Is there such a page for this person? A page that the school has switched off is not reached by a link either. */
export function useReach() {
  const user = useUser();
  return (path: string) => PAGES[user.role].some((p) => fits(p.path, path.split('?')[0]) && open(p, user));
}
