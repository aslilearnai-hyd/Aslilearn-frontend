import { Sheet } from '../frame/Frame';
import { useDays } from '../shared/Days';
import { Usage } from './Usage';
import '../shared/office.css';

/** Students and teachers without a school. */
export default function OwnAccounts() {
  const [days, choice] = useDays();
  return <Sheet note="Students and teachers without a school: in the trial, after it, or paid."><div className="two">{choice}</div><Usage days={days} /></Sheet>;
}
