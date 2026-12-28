import { read, write } from '../data/store';

/** Where a student stopped. Kept on this device only: sent to the server, an opened lesson would count as a started one and lower the subject number. */
export type Stop = { id: string; subject?: string; page?: number; pages?: number };

const lastKey = (user: string) => `asli:last-lesson:${user}`, pageKey = (user: string, id: string) => `asli:book-page:${user}:${id}`;

export const lastStop = (user: string) => read<Stop>(lastKey(user));
export const bookPage = (user: string, id: string) => read<number>(pageKey(user, id)) ?? 1;
export function rememberStop(user: string, stop: Stop) {
  write(lastKey(user), stop);
  if (stop.page) write(pageKey(user, stop.id), stop.page);
}
