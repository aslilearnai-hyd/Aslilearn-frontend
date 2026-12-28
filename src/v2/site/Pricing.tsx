import { useState } from 'react';
import {
  B2C_BOARD_PRICE, B2C_STUDENT_BOTH_PRICE, CLASS_TRACK_MATRIX, IIT_TRACK_SPECS, type IitTrackCode,
} from '@/lib/iit-track-specs';
import { useApi } from '../data/api';
import { Tiles } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { Select } from '../kit/Select';
import { before, classChoices, priceOf, recommended, type Pack, type Period, type Plan, type Prices } from '../pay/rules';
import { Band, Cover, Go, PageTop, Points } from './Parts';
import { Pic } from './Pic';
import { Site } from './Site';

const ABOUT = 'AsliLearn.ai pricing: Board Learning ₹99/month, IIT Foundation ₹249/month with Asli Prep Alpha, Beta or Gamma books by class. '
  + 'Teacher Plan ₹3,999/year.';
const NAME: Record<Plan, string> = { board: 'Boards', both: 'Boards + IIT' };
const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const bookOf = (code: IitTrackCode) => IIT_TRACK_SPECS.find((t) => t.code === code)!;

/** Shown until the server has told its prices, and when it cannot. */
const pack = (label: string, month: number): Pack => ({
  month: { amountInr: month, period: 'month', label }, year: { amountInr: month * 12, period: 'year', label },
});
const USUAL: Record<Plan, Pack> = { board: pack(NAME.board, B2C_BOARD_PRICE), both: pack(NAME.both, B2C_STUDENT_BOTH_PRICE) };
const priceText = (of: Pack) => (['month', 'year'] as const).flatMap((p) => {
  const price = of[p];
  return price ? [`${rupees(price.amountInr)} / ${p}${price.discountPercent ? ` (${price.discountPercent}% off)` : ''}`] : [];
}).join(' · ');

function Choose() {
  const config = useApi<{ plans?: { student?: Prices } }>('/api/billing/config');
  const [cls, setCls] = useState('Class 6'), [plan, setPlan] = useState<Plan>('board'), [wished, setPeriod] = useState<Period>('month');
  const [wishedBook, setBook] = useState<IitTrackCode>('ALPHA');
  const packOf = (p: Plan) => { const told = config.data?.plans?.student?.[p]; return told?.month || told?.year ? told : USUAL[p]; };
  const own = packOf(plan), price = priceOf(own, wished)!, full = before(own, price.period), number = Number(cls.replace(/\D/g, ''));
  const best = bookOf(recommended(cls) as IitTrackCode), book = bookOf(wishedBook).classNumbers.includes(number) ? bookOf(wishedBook) : best;
  const register = `/auth/register?class=${encodeURIComponent(cls)}&track=${book.code}&package=${plan}`;
  return (
    <section className="card site-choose">
      <div>
        <Select label="Class" options={classChoices('').map((c) => ({ value: c, label: c }))} value={cls} onChange={setCls} />
        <Choices<Plan> label="Package" options={(['board', 'both'] as const).map((p) => ({ value: p, title: NAME[p], note: priceText(packOf(p)) }))}
          value={[plan]} onChange={([p]) => setPlan(p)} />
        {own.month && own.year && <Choices<Period> label="Pay monthly or yearly" value={[price.period]} onChange={([p]) => setPeriod(p)} options={[
          { value: 'month', title: 'Monthly', note: `${rupees(own.month.amountInr)} / month` },
          { value: 'year', title: 'Yearly', note: `${rupees(own.year.amountInr)} / year${before(own, 'year') ? '' : ', 12 × monthly'}` },
        ]} />}
        {plan === 'both' ? (
          <fieldset className="picks-set"><legend>IIT material for {cls}</legend>
            <p className="soft field-help">Choose Alpha or Beta (Gamma where offered) so quizzes, Vidya AI and practice exams follow that book. Recommended for
              {' '}{cls}: <b>{best.name}</b>.</p>
            <Tiles className="picks site-books">{IIT_TRACK_SPECS.map((t) => {
              const offered = t.classNumbers.includes(number);
              return (
                <label key={t.code} className="pick" data-off={offered ? undefined : ''}>
                  <input type="radio" name="book" checked={t === book} disabled={!offered} onChange={() => setBook(t.code)} />
                  <Cover of={t} /><span><b>{t.book}</b><small>{t.classes}</small><small>{offered ? t.headline : `Not offered for ${cls}.`}</small></span>
                </label>);
            })}</Tiles></fieldset>
        ) : (
          <p className="site-tip"><Pic name="bulb" /><span>Boards covers school-syllabus videos, notes, quizzes and practice exams. Add IIT Foundation
            anytime for Asli Prep Alpha / Beta books and the tools tied to them.</span></p>
        )}
      </div>
      <aside className="site-ticket" aria-live="polite">
        <p className="soft">Your plan</p>
        <p className="site-price"><b>{rupees(price.amountInr)}</b> / {price.period}</p>
        {full > 0 && <p className="soft"><s>{rupees(full)}</s> {price.discountPercent ? `${price.discountPercent}% yearly discount` : ''}</p>}
        <p>{cls}, {plan === 'both' ? `${book.book} + Boards` : 'Boards'}</p>
        {plan === 'both' && <h3>What you get on {book.book}</h3>}
        <Points of={plan === 'both' ? book.points : ['Board-aligned learning', 'Quizzes and practice', 'Progress tracking']} />
        <Go to={register} look="gold">Start 7-day free trial</Go><Go to={register} look="plain">Create account</Go>
      </aside>
    </section>
  );
}

const Tag = ({ code, main }: { code: IitTrackCode; main?: boolean }) => (
  <span className={`site-tag ${main ? `site-tag-${code.toLowerCase()}` : ''}`}>{bookOf(code).book}</span>
);

export default function Pricing() {
  return (
    <Site path="/pricing" title="Pricing | Board, Board + IIT Alpha/Beta/Gamma — AsliLearn.ai" description={ABOUT}>
      <PageTop picture="books" title="Pick your class, then pick the IIT book">Board learning at ₹99/month, or IIT Foundation at ₹249/month with Asli Prep
        Alpha, Beta or Gamma — class-wise, so quizzes and AI tools follow that material.</PageTop>
      <div className="site-wide site-body">
        <Choose />
        <section className="card site-matrix">
          <h2>Class-wise IIT materials</h2>
          <p className="soft">You choose one Asli Prep book for the child’s class. Vidya, daily quizzes, worksheets and practice exams all pull from that same
            book.</p>
          <table><thead><tr><th scope="col">Class</th><th scope="col">Recommended book</th><th scope="col">Also available</th></tr></thead>
            <tbody>{CLASS_TRACK_MATRIX.map((r) => (
              <tr key={r.classNumber}><th scope="row"><b aria-hidden="true">{r.classNumber}</b>Class {r.classNumber}</th>
                <td><Tag code={r.recommended} main /></td><td>{r.also.map((c) => <Tag key={c} code={c} />)}</td></tr>))}</tbody></table>
        </section>
        <Band picture="board" title="Teacher Plan is ₹3,999/year"
          text="School-wide plans are quoted separately. Book a demo and we’ll tailor access for your campus.">
          <Go to="/auth/register" look="gold">Start 7-Day Free Trial</Go><Go to="/book-a-demo" look="plain">Book a Demo</Go></Band>
      </div>
    </Site>
  );
}
