import { format } from 'date-fns';
import { dayKey } from '../lib/dates.ts';

export type LiveState = 'scheduled' | 'live' | 'ended' | 'cancelled';
/** `over`: it ended or was called off, and stays so until somebody chooses another time. */
export type When = { when: 'now' | 'later' | 'over'; day: string; time: string };
export function whenOf(live?: { status: LiveState; scheduledStartTime?: string }): When {
  const at = live?.status === 'scheduled' && live.scheduledStartTime ? new Date(live.scheduledStartTime) : null;
  return at ? { when: 'later', day: dayKey(at), time: format(at, 'HH:mm') } : { when: !live || live.status === 'live' ? 'now' : live.status === 'scheduled' ? 'later' : 'over', day: '', time: '' };
}
/** The time goes along only when it was changed: the server starts a lesson again when it gets one. */
export function whenBody(now: When, before?: When): { status?: LiveState; scheduledStartTime?: string } {
  if (now.when === 'over' || (before && now.when === before.when && now.day === before.day && now.time === before.time)) return {};
  return now.when === 'now' ? { status: 'live', scheduledStartTime: new Date().toISOString() } : { status: 'scheduled', scheduledStartTime: new Date(`${now.day}T${now.time}`).toISOString() };
}
