import type { Paid } from './rules';

export type Order = { keyId: string; orderId: string; amount: number; currency: string; prefill?: Record<string, string> };
type Checkout = { open(): void; on(event: 'payment.failed', say: (r: { error?: { description?: string } }) => void): void };
const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';
const w = window as unknown as { Razorpay?: new (options: object) => Checkout };

let coming: Promise<void> | undefined;
/** Loaded when somebody pays, not before. A failed load is forgotten, so the next press tries again. */
export function loadRazorpay(): Promise<void> {
  if (w.Razorpay) return Promise.resolve();
  coming ??= new Promise<void>((done, fail) => {
    const script = Object.assign(document.createElement('script'), { src: SCRIPT, onload: done, onerror: fail });
    document.body.append(script);
  }).catch(() => { throw new Error('The payment window did not load. Check your internet connection and try again.'); }).finally(() => { coming = undefined; });
  return coming;
}

/** Opens the window of Razorpay and ends when it has gone, with the reason of the last failed try, if any. A failed try can be repeated inside that window, so it ends nothing. `onPaid` is called whenever the money was taken. */
export const askToPay = (order: Order, description: string, onPaid: (paid: Paid) => void) => new Promise<string>((done) => {
  let why = '';
  const checkout = new w.Razorpay!({
    key: order.keyId, amount: order.amount, currency: order.currency, order_id: order.orderId, name: 'AsliLearn.ai', description, prefill: order.prefill,
    theme: { color: getComputedStyle(document.documentElement).getPropertyValue('--main').trim() },
    handler: (paid: Paid) => { onPaid(paid); done(''); }, modal: { ondismiss: () => done(why) },
  });
  checkout.on('payment.failed', (r) => { why = r.error?.description ?? ''; });
  checkout.open();
});
