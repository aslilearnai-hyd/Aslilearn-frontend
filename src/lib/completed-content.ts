import { getUser } from '@/lib/auth-utils';

/** Finished library items, kept in this browser per person and subject. */
const PREFIX = 'completed_content_';
const own = () => `${PREFIX}${getUser()?._id ?? 'nobody'}_`;

/** Marks from before the person was part of the key belong to nobody: they go to the first person who opens the app here. */
function claimOldMarks() {
  for (const key of Object.keys(localStorage)) {
    if (!/^completed_content_[0-9a-f]{24}$/.test(key)) continue;
    const mine = own() + key.slice(PREFIX.length);
    if (localStorage.getItem(mine) === null) localStorage.setItem(mine, localStorage.getItem(key)!);
    localStorage.removeItem(key);
  }
}

export function completedKey(subjectId: string): string {
  claimOldMarks();
  return own() + subjectId;
}

/** Finished item ids per subject id. */
export function completedBySubject(): Record<string, string[]> {
  claimOldMarks();
  const out: Record<string, string[]> = {};
  for (const key of Object.keys(localStorage)) {
    if (!key.startsWith(own())) continue;
    try {
      const ids = JSON.parse(localStorage.getItem(key)!);
      if (Array.isArray(ids)) out[key.slice(own().length)] = ids.map(String);
    } catch { /* a broken entry counts as nothing finished */ }
  }
  return out;
}
