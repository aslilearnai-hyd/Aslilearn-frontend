/** One rule for a new password, typed or in a file. */
export const PASSWORD_RULE = 'At least 8 characters.', goodPassword = (t: string) => t.trim().length >= 8;
export function passwordMistakes(f: { now: string; next: string }) {
  return { now: f.now ? '' : 'Type the password you use now.', next: !goodPassword(f.next) ? PASSWORD_RULE : f.next === f.now ? 'Choose a different one than now.' : '' };
}
