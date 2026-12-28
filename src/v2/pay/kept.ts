import type { Paid } from './rules';

/** An order whose payment window was opened. Written down before the window opens, because a phone can lose the page while the bank app is on top. `answer`: Razorpay took the money and our server has not confirmed it yet. */
export type Kept = { order: string; what: string; amount: number; answer?: Paid };

const place = (userId: string) => `aslilearn_payment_${userId}`;
/** The browser holds the only true copy: two tabs of one person must see the same payment. */
export function keptPayment(userId: string): Kept | null {
  try { return JSON.parse(localStorage.getItem(place(userId)) ?? 'null') as Kept | null; } catch { return null; }
}
export function keepPayment(userId: string, kept: Kept | null) {
  try { if (kept) localStorage.setItem(place(userId), JSON.stringify(kept)); else localStorage.removeItem(place(userId)); } catch { /* storage full or closed: the page still has it in memory */ }
}
/** Tells when another tab of this browser changed it. Returns the way to stop. */
export function watchPayment(userId: string, changed: (kept: Kept | null) => void) {
  const hear = (e: StorageEvent) => { if (e.key === place(userId) || e.key === null) changed(keptPayment(userId)); };
  window.addEventListener('storage', hear);
  return () => window.removeEventListener('storage', hear);
}
