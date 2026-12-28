import { Link } from 'wouter';
import { showTrialUpgrade } from '@/lib/individual-subscription';
import { buttonClass, Card } from '../kit/basics';
import { Thing } from '../kit/Thing';
import { useUser } from '../data/session';
import { plural } from '../lib/text';

const clock = (time: string) => new Date(time).toLocaleString('en-IN', { weekday: 'long', hour: 'numeric', minute: '2-digit' });

/** What is left of the free trial for Vidya or the AI tools. Nothing for everybody else. The numbers come with the session: ask for it again after each use. */
export function TrialLeft({ of }: { of: 'vidyaChat' | 'generations' }) {
  const usage = useUser().trialUsage;
  if (!usage?.applies) return null;
  const { limit, remaining } = usage[of], left = remaining ?? 0, thing = of === 'vidyaChat' ? 'question' : 'new answer', again = of === 'generations' && !left && usage.generations.resetsAt;
  return (
    <Card className="trial" role="status">
      <div><h2>{left ? `${left} of ${plural(limit, `free ${thing}`)} left` : `Your free ${thing}s are used up`}</h2>
        <p className="soft">{again ? `New ones come on ${clock(again)}. With a plan you need not wait.` : of === 'generations' ? `Your trial has ${limit} a day. Answers that are ready in the library do not count.` : 'They are for the whole trial. With a plan you can ask as much as you like.'}</p></div>
      <Link href="/auth/subscribe" className={buttonClass(left ? 'plain' : 'main')}>See plans</Link>
    </Card>
  );
}

/** On Home: how many days of the free trial are left. */
export function TrialDays() {
  const user = useUser(), days = user.trialDaysLeft;
  if (!showTrialUpgrade(user)) return null;
  return (
    <Card className="trial">
      <Thing name="gift" />
      <div>
        <h2>{days ? `${plural(days, 'day')} left in your trial` : 'Your trial ends today'}</h2>
        <p className="soft">Subscribe now and nothing is lost. You get a receipt with the date it is valid until.</p>
      </div>
      <Link href="/auth/subscribe" className={buttonClass()}>See plans</Link>
    </Card>
  );
}
