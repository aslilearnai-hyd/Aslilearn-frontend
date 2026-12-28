import { differenceInDays } from 'date-fns';
import { classWords } from '../lib/text.ts';

type Class = { classNumber?: string; section?: string };
/** 8A. A finished class is called "Finished 12", with its section behind it. */
export const shortName = (c: Class) => `${c.classNumber ?? ''}${c.section ?? ''}`;
export const longName = (c: Class) => (/^finished/i.test(c.classNumber ?? '') ? [c.classNumber, c.section].filter(Boolean).join(' ') : classWords(shortName(c)));

export const byText = (a: string, b: string) => a.localeCompare(b, 'en', { numeric: true, sensitivity: 'base' });
export const inOrder = <T extends Class>(classes: T[]) => [...classes].sort((a, b) => byText(shortName(a), shortName(b)));

/** The server lists students the school has removed as well. */
export const present = <T extends { fullName: string; deletedAt?: string | null }>(rows: T[]) => rows.filter((p) => !p.deletedAt).sort((a, b) => byText(a.fullName, b.fullName));

type Account = { isActive?: boolean; lastLogin?: string | null };
/** Can sign in. */
export const isActive = (p: Account) => p.isActive !== false;

const QUIET_DAYS = 7;
/** Did not sign in for a week. Who is switched off cannot. */
export const isQuiet = (p: Account, now = new Date()) => isActive(p) && (!p.lastLogin || differenceInDays(now, new Date(p.lastLogin)) >= QUIET_DAYS);
