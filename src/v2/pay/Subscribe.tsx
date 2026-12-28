import { useEffect, useState, type ReactNode } from 'react';
import { ArrowLeft, CircleAlert, LogOut, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { Link } from 'wouter';
import { formatInr, formatReceiptDate, receiptFromUser, showActiveReceipt } from '@/lib/individual-subscription';
import { IIT_TRACK_SPECS, type IitTrackCode } from '@/lib/iit-track-specs';
import mark from '../assets/logo-mark.webp';
import { useApi } from '../data/api';
import { signOut, useUser, type User } from '../data/session';
import { mustPay } from '../auth/rules';
import { Button, buttonClass, Card, Chip, Head } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { Segment } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { useFocusWhenLost } from '../kit/room';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { HOME } from '../pages';
import { Facts } from '../shared/Facts';
import { Legal } from '../shared/Legal';
import { Receipt } from '../shared/Receipt';
import { mailTo, SUPPORT } from '../shared/support';
import { before, classChoices, classLabel, plansFor, priceOf, recommended, tracksFor, type Paid, type Period, type Plan, type Prices } from './rules';
import type { Kept } from './kept';
import { usePayment, type Trouble } from './usePayment';
import './pay.css';

/** One time is sold, not a rate: nothing is charged again. */
const per = (period: Period) => (period === 'year' ? 'for one year' : 'for one month');
const PLAN: Record<Plan, { title: string; note: string }> = {
  board: { title: 'Boards', note: 'School syllabus: videos, notes, quizzes and practice exams' },
  both: { title: 'Boards + IIT', note: 'All of Boards, and the Asli Prep IIT books with their quizzes and exams' },
};
/** A teacher may teach every class. A class chosen once can be changed, not taken away: the server keeps the last one. */
const EVERY = { value: '', label: 'All classes' };
type Pay = ReturnType<typeof usePayment>;

/** What it costs and the button. Stands beside the choice on a computer and below it on a phone. */
function Bill({ title = 'Your choice', rows, amount, period, full = 0, children }: { title?: string; rows: [string, string][]; amount?: number; period: Period; full?: number; children: ReactNode }) {
  return (
    <Card className="bill">
      <Head title={title} />
      <Facts items={rows} />
      {amount !== undefined && <p className="bill-price"><strong>{formatInr(amount)}</strong> {per(period)}{full > amount && <><br /><s className="soft">{formatInr(full)}</s> <Chip tone="ok">You save {formatInr(full - amount)}</Chip></>}</p>}
      <p>One payment. It does not renew by itself.</p>
      {children}
      <Legal start="By paying" />
      <p className="soft bill-safe"><ShieldCheck aria-hidden="true" />You pay in a window of Razorpay. AsliLearn does not see your card or UPI details.</p>
    </Card>
  );
}
const PayButton = ({ pay, amount, missing, onPay }: { pay: Pay; amount: number; missing?: string; onPay: () => void }) => (
  <>
    <Button className="full" busy={pay.opening} disabled={Boolean(missing)} onClick={onPay}>{pay.opening ? 'Opening the payment window' : `Pay ${formatInr(amount)}`}</Button>
    {missing && <p className="soft">Choose {missing} first.</p>}
    {pay.note && <p className="pay-note" role="alert"><CircleAlert aria-hidden="true" /><span>{pay.note}</span></p>}
    {pay.kept && !pay.opening && <Unpaid kept={pay.kept} onForget={pay.forget} />}
  </>
);

/** The payment window was opened and we never heard that it was paid. Mostly nothing was; the bank may say otherwise. */
const Unpaid = ({ kept, onForget }: { kept: Kept; onForget: () => void }) => (
  <div className="pay-note" role="alert"><CircleAlert aria-hidden="true" /><div>
    <p>Your last payment was not finished: {kept.what}, {formatInr(kept.amount)}. If money has left your account, do not pay again: <a className="link" href={mailTo('Paid, but my plan is not on', `Order number: ${kept.order}\nAmount: ${kept.amount} rupees\nFor: ${kept.what}`)}>write to {SUPPORT}</a> with the order number {kept.order}.</p>
    <Button look="quiet" small onClick={onForget}>No money has left</Button>
  </div></div>
);

function OwnPlan({ pay }: { pay: Pay }) {
  const user = useUser(), role = user.role === 'teacher' ? 'teacher' : 'student', own = classLabel(user.classNumber);
  const config = useApi<{ configured: boolean; keyId: string; plans: Record<'student' | 'teacher', Prices> }>('/api/billing/config');
  const [chosenClass, setClass] = useState(own), [chosenPlan, setPlan] = useState<Plan>(user.iitCategories?.length ? 'both' : 'board'), [chosenPeriod, setPeriod] = useState<Period>('month'), [chosenTrack, setTrack] = useState(user.iitCategories?.[0] ?? '');
  if (config.isPending) return <Card><Loading rows={5} label="Loading the plans" /></Card>;
  const prices = config.data?.plans?.[role], plans = plansFor(prices ?? {}, chosenClass);
  if (!prices || !plans.length) return <Card><Failed what="The prices" onRetry={() => void config.refetch()} /></Card>;

  // what is chosen may not exist for this class or plan: then the nearest thing that does
  const plan = plans.includes(chosenPlan) ? chosenPlan : plans[0], pack = prices[plan]!, price = priceOf(pack, chosenPeriod)!, period = price.period;
  const tracks = tracksFor(chosenClass), best = recommended(chosenClass), track = plan === 'both' ? (tracks.find((t) => t.code === chosenTrack)?.code ?? best) : '';
  const book = IIT_TRACK_SPECS.find((t) => t.code === track), open = config.data!.configured && Boolean(config.data!.keyId);
  const missing = !chosenClass && role === 'student' ? 'a class' : plan === 'both' && !track ? 'an IIT book' : undefined;
  const start = () => void pay.pay({ packageType: plan, period, classLabel: chosenClass, track }, `${PLAN[plan].title}, ${chosenClass || EVERY.label}`, price.amountInr);
  return (
    <div className="pay-room">
      <Card className="pay-choice">
        <Select label="Class" placeholder="Choose a class" options={[...(role === 'teacher' && !own ? [EVERY] : []), ...classChoices(own).map((c) => ({ value: c, label: c }))]} value={chosenClass} onChange={setClass} />
        <Choices<Plan> label="Plan" options={plans.map((p) => { const from = priceOf(prices[p], chosenPeriod)!; return { value: p, ...PLAN[p], end: <><b>{formatInr(from.amountInr)}</b><small>{per(from.period)}</small></> }; })} value={[plan]} onChange={([p]) => setPlan(p)} />
        {plan === 'both' && <Choices<IitTrackCode> label="IIT book" help="Quizzes, Vidya and practice exams follow this book." options={tracks.map((t) => ({ value: t.code, title: t.book, note: `${t.headline}. ${t.classes}.`, end: t.code === best && <Chip>Best for {chosenClass}</Chip> }))} value={track ? [track] : []} onChange={([t]) => setTrack(t)} />}
        {pack.month && pack.year && <Segment label="Pay for" showLabel options={[{ value: 'month', label: 'One month' }, { value: 'year', label: before(pack, 'year') ? `One year, save ${formatInr(before(pack, 'year') - pack.year.amountInr)}` : 'One year' }]} value={period} onChange={setPeriod} />}
        {book && <div><h3>What you get with {book.book}</h3><ul className="points-list">{book.points.map((p) => <li key={p}>{p}</li>)}</ul></div>}
        <p><a className="link" href="/resources">See the IIT books and tools</a></p>
      </Card>
      <Bill rows={[['Plan', PLAN[plan].title], ['Class', chosenClass || (role === 'teacher' ? EVERY.label : '')], ['IIT book', book?.book ?? '']]} amount={price.amountInr} period={period} full={before(pack, period)}>
        {plan === 'board' && user.subscriptionStatus === 'active' && Boolean(user.iitCategories?.length) && <p className="pay-note" role="alert"><CircleAlert aria-hidden="true" /><span>This plan has no IIT book. Yours closes when you pay, also for the time you have already paid.</span></p>}
        {open ? <PayButton pay={pay} amount={price.amountInr} missing={missing} onPay={start} /> : <Closed />}
      </Bill>
    </div>
  );
}
const Closed = () => <div className="pay-note"><CircleAlert aria-hidden="true" /><span>Paying online is not open yet. <a className="link" href={mailTo('I want to subscribe')}>Write to {SUPPORT}</a> to subscribe.</span></div>;

function SchoolPlan({ pay }: { pay: Pay }) {
  const config = useApi<{ onlineEnabled: boolean; paymentMode: string; plan: { amountInr: number } }>('/api/billing/student-school-plan');
  if (config.isPending) return <Card><Loading rows={3} label="Loading your plan" /></Card>;
  if (!config.data?.plan) return <Card><Failed what="Your plan" onRetry={() => void config.refetch()} /></Card>;
  const { onlineEnabled, paymentMode, plan: { amountInr } } = config.data;
  if (!onlineEnabled || amountInr < 1) return <Card><Empty picture="people" title={onlineEnabled ? 'Your school has not set the fee yet' : 'Your school collects this payment'} text="Please ask your school office. They switch your account on.">{amountInr > 0 && <p><b>{formatInr(amountInr)}</b> for one year</p>}</Empty></Card>;
  return (
    <Bill title="School fee" rows={[['Plan', 'School student, one year']]} amount={amountInr} period="year">
      <PayButton pay={pay} amount={amountInr} onPay={() => void pay.pay({ packageType: 'school', period: 'year' }, 'School student, one year', amountInr)} />
      {paymentMode === 'both' && <p className="soft">You can also pay at your school office.</p>}
    </Bill>
  );
}

/** The money is there, our server has not confirmed it. Nothing on this page may ask for it a second time. */
function Waiting({ kept, answer, confirming, trouble, onAgain, onForget }: { kept: Kept; answer: Paid; confirming: boolean; trouble: Trouble | null; onAgain: () => void; onForget: () => void }) {
  const number = answer.razorpay_payment_id, [sure, setSure] = useState(false);
  if (confirming) return <Card><Head title="Payment received" note="Your plan is being switched on. Please keep this page open." /><Loading rows={2} label="Switching your plan on" /></Card>;
  return (
    <Card>
      <Head title="Your payment arrived, your plan is not on yet" note={trouble?.final ? `Please do not pay again. Write to ${SUPPORT} with the payment number, they will switch it on.` : `Please do not pay again. Ask once more in a minute. If it still does not work, write to ${SUPPORT} with the payment number.`} />
      <div role="alert">{trouble?.text && <p className="pay-note"><CircleAlert aria-hidden="true" /><span>{trouble.text}</span></p>}</div>
      <Facts items={[['Paid for', kept.what], ['Amount', formatInr(kept.amount)], ['Payment number', number], ['Order number', kept.order]]} />
      <div className="card-actions">
        <Button icon={RefreshCw} look={trouble?.final ? 'plain' : 'main'} onClick={onAgain}>Confirm again</Button>
        <a className={buttonClass(trouble?.final ? 'main' : 'plain')} href={mailTo('Paid, but my plan is not on', `Payment number: ${number}\nOrder number: ${kept.order}\nAmount: ${kept.amount} rupees\nPaid for: ${kept.what}`)}><Mail aria-hidden="true" />Write to support</a>
        <Window open={sure} onOpenChange={setSure} title="Has support told you that it is solved?" note="Only then go on. This payment and its number are removed from the page, and the plans show again." trigger={<Button look="quiet">Support has told me it is solved</Button>} footer={<><Button look="plain" onClick={() => setSure(false)}>Not yet</Button><Button onClick={onForget}>Remove this payment and show the plans</Button></>}>{null}</Window>
      </div>
    </Card>
  );
}

/** The sentence under the title: where this person stands. */
function standing(u: User, until: string | null | undefined): [string, string] {
  if (u.isSchoolManagedSubscription && u.subscriptionStatus !== 'active') return ['Your school fee', 'Your account opens when the fee is paid. Your work is kept.'];
  if (u.subscriptionStatus === 'active') return ['Your plan', `It is active${until ? ` until ${formatReceiptDate(until)}` : ''}. If you pay now, the new time is added at the end. A new class or plan opens at once.`];
  if (u.trialActive) return ['Choose your plan', `${u.trialDaysLeft ? `${plural(u.trialDaysLeft, 'day')} left in your free trial` : 'Your free trial ends today'}. A plan starts on the day you pay.`];
  return ['Choose your plan', `${until ? `Your plan ended on ${formatReceiptDate(until)}` : 'Your free trial has ended'}. Your work is still here and opens again when you subscribe.`];
}

export default function Subscribe() {
  const user = useUser(), pay = usePayment(user._id), known = receiptFromUser(user), locked = mustPay(user);
  const [title, note] = pay.receipt ? ['Thank you', 'Your payment is confirmed and your plan is on.'] : pay.kept?.answer ? ['Your payment', 'You have paid. Only the switching on is left.'] : standing(user, known?.validUntil);
  const heading = useFocusWhenLost<HTMLHeadingElement>('card', pay.receipt ? 'done' : pay.kept?.answer ? `${pay.confirming}` : 'choose');
  useEffect(() => { document.title = 'Plans, AsliLearn.ai'; }, []);
  return (
    <div className="pay">
      <header className="pay-bar">
        <span className="login-logo"><img src={mark} alt="" />AsliLearn.ai</span>
        {!locked && <Link href={HOME[user.role]} className={buttonClass('plain', true)}><ArrowLeft aria-hidden="true" />Home</Link>}
        <Button look="plain" small icon={LogOut} onClick={() => void signOut()}>Sign out</Button>
      </header>
      <main className="sheet">
        <div className="sheet-top"><div><h1 ref={heading} tabIndex={-1}>{title}</h1><p className="soft">{note}</p></div>{pay.receipt && <div className="sheet-actions"><Link href={HOME[user.role]} className={buttonClass()}>Start learning</Link></div>}</div>
        {pay.receipt ? <Receipt receipt={pay.receipt} />
          : pay.kept?.answer ? <Waiting kept={pay.kept} answer={pay.kept.answer} confirming={pay.confirming} trouble={pay.trouble} onAgain={pay.again} onForget={pay.forget} />
            : <>{user.isSchoolManagedSubscription ? <SchoolPlan pay={pay} /> : <OwnPlan pay={pay} />}{known && showActiveReceipt(user) && <Receipt receipt={known} />}</>}
      </main>
    </div>
  );
}
