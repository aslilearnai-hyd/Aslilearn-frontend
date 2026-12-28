import type { ComponentType } from 'react';
import type { Option } from './kit/Select';

export type Role = 'student' | 'teacher' | 'admin' | 'super-admin';
type Load = () => Promise<{ default: ComponentType }>;

/** `feature`: the name a school can switch off for this role (see lib/school-role-access). With several, one is enough. Home has none: everybody lands there. `tab`: name in the tab bar of its menu item. `bare`: fills the window, without menu and top bar. */
export type Page = { path: string; menu: string; title: string; tab?: string; feature?: string | string[]; school?: true; bare?: true; load: Load };

/** The only list of v2 pages: the router, the menu, the tabs, the search and the switch between old and new all read it. */
export const PAGES: Record<Role, Page[]> = { student: [], teacher: [], admin: [], 'super-admin': [] };

/** What a portal adds to the top bar: its own news, and a search that finds more than pages. */
export type FinderProps = { onFound: (more: Option[]) => void };
export const BELLS: Partial<Record<Role, ComponentType>> = {};
export const FINDERS: Partial<Record<Role, ComponentType<FinderProps>>> = {};

export const PUBLIC_PAGES: { path: string; load: Load }[] = [
  { path: '/signin', load: () => import('./auth/Login') },
  { path: '/auth/login', load: () => import('./auth/Login') },
  { path: '/auth/register', load: () => import('./auth/Register') },
];

/** The plans. For everybody signed in who pays without a school, in every role: it belongs to no portal and has no menu. */
export const PAY: { path: string; load: Load } = { path: '/auth/subscribe', load: () => import('./pay/Subscribe') };

export const HOME: Record<Role, string> = {
  student: '/dashboard', teacher: '/teacher/dashboard', admin: '/admin/dashboard', 'super-admin': '/super-admin/dashboard',
};

/** '/quiz/:id' fits '/quiz/42'. */
export const fits = (pattern: string, path: string) =>
  new RegExp(`^${pattern.replace(/:[^/]+/g, '[^/]+')}/?$`).test(path);

/** Portals that show the new screens. Set at build time, so a portal can go live or go back alone. */
const LIVE = String(import.meta.env?.VITE_V2_PORTALS ?? '').split(',').map((s) => s.trim());

export function isV2(path: string, role: Role | undefined, live: string[] = LIVE): boolean {
  if (live.includes('login') && PUBLIC_PAGES.some((p) => fits(p.path, path))) return true;
  if (fits(PAY.path, path)) return live.includes('login') || Boolean(role && live.includes(role)); // the new portals send people here
  const inPortal = (r: Role) => live.includes(r) && PAGES[r].some((p) => fits(p.path, path));
  // nobody known yet: the new app asks the server who it is, and shows the new sign-in page
  return role ? inPortal(role) : live.includes('login') && (Object.keys(PAGES) as Role[]).some(inPortal);
}
