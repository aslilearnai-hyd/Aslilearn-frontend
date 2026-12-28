import { CLASS_TRACK_MATRIX, IIT_TRACK_SPECS, classNumbersFromLabel, tracksForClass, type IitTrackCode } from '../../lib/iit-track-specs.ts';

export type Period = 'month' | 'year';
export type Price = { amountInr: number; listPriceInr?: number; discountPercent?: number; period: Period; label: string };
export type Pack = Record<Period, Price | null>;
/** The old page sells these two; the server can also price "iit" alone. */
export type Plan = 'board' | 'both';
export type Prices = Partial<Record<Plan, Pack>>;

/** What Razorpay hands over after a payment. The server needs all three to switch the plan on. */
export type Paid = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };

/** '8', 'Class 8' and 'class 8A' are one class. '' when it is none of 6 to 12. */
export const classLabel = (value: string | undefined) => { const n = classNumbersFromLabel(value?.match(/\d+/)?.[0]); return n ? `Class ${n}` : ''; };

/** Plans are sold for class 6 to 10. Somebody in class 11 or 12 keeps the own class. */
export const classChoices = (own: string) => [6, 7, 8, 9, 10].map((n) => `Class ${n}`).concat(/1[12]$/.test(own) ? [own] : []);

/** No class chosen yet: every track can still be the right one. */
export const tracksFor = (label: string) => (label ? tracksForClass(label) : IIT_TRACK_SPECS);
export const recommended = (label: string): IitTrackCode | '' => CLASS_TRACK_MATRIX.find((r) => `Class ${r.classNumber}` === label)?.recommended ?? '';

/** The plans with a price that this class can buy. */
export const plansFor = (prices: Prices, label: string): Plan[] =>
  (['board', 'both'] as const).filter((p) => (prices[p]?.month || prices[p]?.year) && (p === 'board' || !label || tracksForClass(label).length > 0));

/** The price for the wished time, or the only one there is. */
export const priceOf = (pack: Pack | undefined, period: Period): Price | null => pack?.[period] ?? pack?.month ?? pack?.year ?? null;

/** What it would cost without the discount: the list price, or for a year twelve single months. 0: there is nothing to save. */
export function before(pack: Pack, period: Period): number {
  const price = pack[period], full = price?.listPriceInr ?? (period === 'year' ? (pack.month?.amountInr ?? 0) * 12 : 0);
  return price && full > price.amountInr ? full : 0;
}

/** Asking again can help: no connection, the server is down, or (409) another tab is asking for the same payment right now. The other answers stay as they are. */
export const canAskAgain = (status: number) => [0, 401, 409, 429].includes(status) || status >= 500;
