import { formatInr, formatReceiptDate, type SubscriptionReceipt } from '@/lib/individual-subscription';
import { Boxes, Card, Chip, Head, Row } from '../kit/basics';
import { Thing } from '../kit/Thing';
import { Facts } from './Facts';

/** The formatters write a dash for "not known"; here an unknown line is left out. */
const known = (text: string) => (text === '—' ? '' : text);

/** What was paid, for how long, and the payments before. */
export function Receipt({ receipt: r }: { receipt: SubscriptionReceipt }) {
  const before = r.recentPayments?.slice(0, 5) ?? [];
  return (
    <Card>
      <Head title="Your subscription">{r.statusLabel && <Chip tone="ok">{r.statusLabel}</Chip>}</Head>
      <Facts items={[['Plan', r.planLabel || r.paidPackageLabel], ['Paid for', r.periodLabel || r.subscriptionPeriodLabel], ['Amount', known(formatInr(r.amountInr ?? r.lastPaymentAmountInr))], ['Paid on', known(formatReceiptDate(r.paidOn || r.lastPaidAt))], ['Valid until', known(formatReceiptDate(r.validUntil || r.subscriptionExpiresAt))], ['Payment number', r.paymentReference]]} />
      {before.length > 0 && <div className="report-group"><h3>Payments</h3><Boxes>{before.map((p, i) => (
        <Row key={p.paymentReference || i} lead={<Thing name="certificate" />} title={p.packageLabel || r.planLabel || 'Plan'} note={[p.periodLabel, `paid on ${formatReceiptDate(p.paidAt)}`, p.validUntil && `valid until ${formatReceiptDate(p.validUntil)}`].filter(Boolean).join(', ')}><b>{formatInr(p.amountInr)}</b></Row>
      ))}</Boxes></div>}
    </Card>
  );
}
