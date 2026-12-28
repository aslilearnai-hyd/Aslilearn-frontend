import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import type { SubscriptionReceipt } from '@/lib/individual-subscription';
import { api, ApiError } from '../data/api';
import { keepPayment, keptPayment, watchPayment, type Kept } from './kept';
import { askToPay, loadRazorpay, type Order } from './razorpay';
import { canAskAgain, type Paid } from './rules';

/** Why it is not confirmed. `final`: asking again cannot help, only support can. */
export type Trouble = { text: string; final: boolean };
const PAUSES = [0, 2000, 5000]; // Razorpay may need a moment before the payment counts as taken

export function usePayment(userId: string) {
  const client = useQueryClient(), [kept, setKept] = useState(() => keptPayment(userId)), [opening, setOpening] = useState(false), [confirming, setConfirming] = useState(Boolean(kept?.answer));
  const [receipt, setReceipt] = useState<SubscriptionReceipt | null>(null), [trouble, setTrouble] = useState<Trouble | null>(null), [note, setNote] = useState(''), asking = useRef('');

  const keep = (next: Kept | null) => { keepPayment(userId, next); setKept(next); };
  const forget = () => { keep(null); setTrouble(null); };

  async function ask(answer: Paid): Promise<Trouble | null> {
    let last: Trouble | null = null;
    for (const pause of PAUSES) {
      await new Promise((r) => setTimeout(r, pause));
      try {
        const done = await api<{ receipt: SubscriptionReceipt }>('/api/billing/individual/verify', { method: 'POST', body: answer });
        keepPayment(userId, null);
        await client.invalidateQueries(); // the plan opens lessons and tools: everything known so far is old
        setReceipt(done.receipt); forget();
        return null;
      } catch (e) {
        const { status, message } = e instanceof ApiError ? e : { status: 0, message: '' };
        last = { text: status && status < 500 ? message : '', final: !canAskAgain(status) };
        if (last.final) break;
      }
    }
    return last;
  }
  async function confirm(answer: Paid) {
    if (asking.current === answer.razorpay_payment_id) return;
    asking.current = answer.razorpay_payment_id; setConfirming(true); setTrouble(null);
    setTrouble(await ask(answer)); setConfirming(false); asking.current = '';
  }
  useEffect(() => {
    if (kept?.answer) void confirm(kept.answer); // of an earlier visit
    return watchPayment(userId, (next) => { setKept(next); if (next?.answer) void confirm(next.answer); else if (!next) void client.invalidateQueries(); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps -- once: the page is made anew for another person

  /** `price` in rupees is what the page shows: nobody is asked for another amount. */
  async function pay(body: object, what: string, price: number) {
    setOpening(true); setNote('');
    const paidElsewhere = () => { const now = keptPayment(userId); if (now?.answer) { setKept(now); void confirm(now.answer); } return Boolean(now?.answer); };
    try {
      if (paidElsewhere()) return;
      await loadRazorpay();
      const order = await api<Order>('/api/billing/individual/order', { method: 'POST', body });
      if (order.amount !== Math.round(price * 100)) {
        await client.invalidateQueries();
        throw new Error('The price has just changed. The new one is shown now. Please look at it and press again.');
      }
      if (paidElsewhere()) return;
      const opened: Kept = { order: order.orderId, what, amount: price };
      keep(opened);
      // inside the answer of Razorpay itself, so it also counts when it comes after the window was closed
      const why = await askToPay(order, what, (answer) => { keep({ ...opened, answer }); void confirm(answer); });
      if (why) setNote(`The payment did not work: ${why.replace(/[.\s]+$/, '')}.`);
    } catch (e) {
      setNote(e instanceof TypeError ? 'The server cannot be reached. Check your internet connection and try again. Nothing was paid.' : (e as Error).message);
    } finally { setOpening(false); }
  }
  return { opening, kept, confirming, trouble, receipt, note, pay, again: () => kept?.answer && void confirm(kept.answer), forget };
}
