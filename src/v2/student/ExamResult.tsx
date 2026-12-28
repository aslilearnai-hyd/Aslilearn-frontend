import { useMemo, useState, type ReactNode } from 'react';
import { format } from 'date-fns';
import { ArrowLeft, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Boxes, Button, buttonClass, Card, Chip, Head, Meter, Row, Stats, Tabs } from '../kit/basics';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { plural, spent } from '../lib/text';
import { useExams, useRanks, useResults, useSubjects } from './data';
import { examLists, examTitle, type Taken } from './exam-rules';
import { byChapter, byDifficulty, byIdea, byKind, bySubject, FILTERS, grade, highlights, isTimed, losses, marksOf, paces, paperLines, sides, toneOf, weakChapters, type Bar, type Line, type Review, type Sum } from './paper';
import { subjectOf } from '../shared/lesson';
import { statusOf } from '../shared/SolvedCard';
import { SolvedCard } from './SolvedCard';
import { Score } from './Score';
import { useVidya, vidyaLink } from './vidya';
import './exams.css';

type View = { review: Review; lines: Line[]; taken?: Taken; here: (tab: string, more?: string) => string };

/** Where a student reads about a chapter again. */
function useReadLink() {
  const { subjects } = useSubjects();
  return (subject: string, chapter: string) => { const own = subjectOf(subject, subjects); return own ? `/subject/${own._id}?focus=${encodeURIComponent(chapter)}` : `/learning-paths`; };
}
const Bars = ({ items }: { items: Bar[] }) => <ul className="bars">{items.map((b) => <li key={b.name}><p><b>{b.name}</b><span>{b.percent}%</span></p><Meter value={b.percent} label={b.name} tone={toneOf(b.percent)} /><small>{b.note}</small></li>)}</ul>;
const counts = (s: Sum) => [`${s.right} of ${s.all} right`, s.wrong && `${s.wrong} wrong`, s.left && `${s.left} left out`].filter(Boolean).join(', ');
const Points = ({ items }: { items: string[] }) => <ul className="rules">{items.map((t) => <li key={t}>{t}</li>)}</ul>;

function Overview({ review: { result }, lines, taken, here }: View) {
  const { earned, cut, open: more } = marksOf(lines), weak = weakChapters(lines), read = useReadLink(), rank = taken?.rank;
  return (
    <>
      <Score percent={result.percentage} title={`${result.correctAnswers} of ${result.totalQuestions} right, grade ${grade(result.percentage)}`} action={<Link href={here('questions', result.wrongAnswers ? '&show=wrong' : '')} className={buttonClass('plain')}>{result.wrongAnswers ? 'See my mistakes' : 'See all questions'}</Link>}>
        <p>{result.obtainedMarks} of {result.totalMarks} marks{cut > 0 && `: ${earned} earned, ${cut} cut for wrong answers`}.{more > 0 && ` There were ${more} more to win.`}</p>{rank && <p>Rank {rank.rank} of {rank.totalStudents}{(taken?.tries.length ?? 1) > 1 && ', from your best try'}.</p>}
      </Score>
      <Stats items={[
        { value: String(result.correctAnswers), title: 'Right', note: `of ${plural(result.totalQuestions, 'question')}`, picture: 'certificate' }, { value: String(result.wrongAnswers), title: 'Wrong', note: cut ? `${plural(cut, 'mark')} cut` : 'No marks cut', picture: 'notebook' },
        { value: String(result.unattempted), title: 'Left out', note: 'Not answered', picture: 'paper' }, { value: spent(result.timeTaken), title: 'Time', note: `About ${spent(result.timeTaken / Math.max(1, result.totalQuestions))} for each`, picture: 'clock' },
      ]} />
      {weak.length > 0 ? (
        <Card><Head title="Read these again first" note="The chapters where most marks were lost."><Link href={here('plan')} className={buttonClass('plain', true)}>My study plan</Link></Head>
          <Boxes first={4}>{weak.map((s) => <Row key={s.name} href={read(s.subject, s.name)} lead={<Thing name="learn" />} title={s.name} note={[s.subject, counts(s)].filter(Boolean).join(', ')} />)}</Boxes></Card>
      ) : lines.length > 0 && <Card><Empty picture="trophy" title="No weak chapter" text="In every chapter of this exam at least 70% was right. Well done." /></Card>}
    </>
  );
}

function ReportTab({ review: { result }, lines }: View) {
  const good = highlights(lines, result.percentage), lost = losses(lines);
  return (
    <>
      <Card><Head title="What went well" />{good.length ? <Boxes>{good.map((h) => <Row key={h.title} lead={<Thing name="trophy" />} title={h.title} note={h.note} />)}</Boxes> : <p>Every right answer counts: {plural(result.correctAnswers, 'question')} this time.</p>}</Card>
      <Card><Head title="Where marks were lost" />{lost.length ? <Boxes>{lost.map((l) => <Row key={l.title} lead={<Thing name="notebook" />} title={l.title} note={l.note} />)}</Boxes> : <p>Nowhere. You have every mark of this exam.</p>}</Card>
      {lost.length > 0 && <Card><Head title="What helps now" /><ol className="helps">{lost.map((l) => <li key={l.title}>{l.help}</li>)}</ol></Card>}
    </>
  );
}

function Questions({ review, lines, here }: View) {
  const [, go] = useLocation(), show = new URLSearchParams(useSearch()).get('show') ?? '', filter = FILTERS.find((f) => f.value === show) ?? FILTERS[0], list = lines.filter(filter.is);
  const [more, setMore] = useState(10);
  const used = FILTERS.filter((f) => !f.value || lines.some(f.is));
  if (!lines.length) return <Card><Empty picture="paper" title="The questions are not saved" text="Your marks are, but the questions of this exam were removed." /></Card>;
  return (
    <>
      <div className="filter"><Select label="Show" options={used.map((f) => ({ value: f.value, label: f.label, note: plural(lines.filter(f.is).length, 'question') }))} value={filter.value} onChange={(v) => { setMore(10); go(here('questions', v && `&show=${v}`), { replace: true }); }} /></div>
      {!list.length && <Card><Empty picture="trophy" title="None of these" text="No question of this exam belongs here." /></Card>}
      {list.slice(0, more).map((line) => <SolvedCard key={line.q._id} line={line} />)}
      {list.length > more && <div className="card-actions"><Button look="plain" onClick={() => setMore(more + 20)}>Show more questions</Button></div>}
      <p className="only-readers" role="status">{review.result.examTitle}: {plural(list.length, 'question')}</p>
    </>
  );
}

function Topics({ lines }: View) {
  const read = useReadLink(), chapters = byChapter(lines), subjects = bySubject(lines);
  return (
    <>
      {subjects.length > 1 && <Card><Head title="Subjects" /><Bars items={subjects.map((s) => ({ name: s.name, note: counts(s), percent: s.percent }))} /></Card>}
      <Card><Head title="Chapters" note="The weakest first. Open one to read it again." />
        {chapters.length ? <Boxes first={12}>{chapters.map((s) => <Row key={s.name} href={read(s.subject, s.name)} title={s.name} note={counts(s)} lead={<Thing name="learn" />}><Chip tone={toneOf(s.percent)}>{s.percent}%</Chip></Row>)}</Boxes>
          : <Empty picture="books" title="No chapters named" text="The questions of this exam do not say their chapter." />}</Card>
    </>
  );
}

const NoTimes = () => <Card><Empty picture="clock" title="No times for this exam" text="The time of each question was not measured." /></Card>;
function Timing({ lines, here, review }: View) {
  if (!isTimed(lines)) return <NoTimes />;
  const most = Math.max(...lines.map((l) => Math.max(l.time, l.ideal)));
  return (
    <>
      <Card><Head title="Time and result" note={`${spent(review.result.timeTaken)} in all, about ${spent(review.result.timeTaken / lines.length)} for a question.`} />
        <Boxes>{paces(lines).map((p) => <Row key={p.title} href={p.n ? here('questions', `&show=${p.filter}`) : undefined} lead={<Thing name="clock" tone={p.n ? p.tone : 'info'} />} title={p.title} note={p.note}><Chip tone={p.n ? p.tone : 'info'}>{p.n}</Chip></Row>)}</Boxes></Card>
      <Card><Head title="Each question" note="The mark in the bar shows the time a question like this should take." />
        <ol className="times">{lines.map((l) => <li key={l.q._id}><span>{l.n}</span><div className={`time-bar tone-${statusOf(l).tone}`}><i style={{ width: `${(l.time / most) * 100}%` }} /><b style={{ left: `${(l.ideal / most) * 100}%` }} /></div><small>{l.time ? spent(l.time) : 'Not opened'}, {statusOf(l).text.toLowerCase()}</small></li>)}</ol></Card>
    </>
  );
}

function Insights({ review, lines, taken }: View) {
  const at = taken?.tries.findIndex((t) => t._id === review.result._id) ?? -1, good = highlights(lines, review.result.percentage, at >= 0 ? taken!.tries[at + 1]?.percentage : undefined);
  return (
    <>
      {good.length > 0 && <Card><Head title="Be proud of this" /><Boxes>{good.map((h) => <Row key={h.title} lead={<Thing name="trophy" />} title={h.title} note={h.note} />)}</Boxes></Card>}
      <Card><Head title="How you worked" /><Bars items={sides(lines)} /></Card>
      <Card><Head title="Easy to hard" /><Bars items={byDifficulty(lines).map((s) => ({ name: s.name, note: counts(s), percent: s.percent }))} /></Card>
    </>
  );
}

const Table = ({ title, rows, first, timed }: { title: string; rows: Sum[]; first: string; timed: boolean }) => (rows.length > 0 && (
  <Card><Head title={title} />
    <table className="sums"><thead><tr><th scope="col">{first}</th><th scope="col">Right</th><th scope="col">Wrong</th><th scope="col">Left out</th>{timed && <th scope="col">Time for each</th>}</tr></thead>
      <tbody>{rows.map((s) => <tr key={s.name}><th scope="row">{s.name}</th><td>{s.right}</td><td>{s.wrong}</td><td>{s.left}</td>{timed && <td>{spent(s.time / s.all)}</td>}</tr>)}</tbody></table></Card>
));
const Advanced = ({ lines }: View) => { const timed = isTimed(lines); return (
  <><Table title="Kinds of questions" first="Kind" rows={byKind(lines)} timed={timed} /><Table title="Level" first="Level" rows={byDifficulty(lines)} timed={timed} /><Table title="Knowing and using" first="Question about" rows={byIdea(lines)} timed={timed} /><Table title="Subjects" first="Subject" rows={bySubject(lines)} timed={timed} /></>
); };

function Plan({ lines, here }: View) {
  const read = useReadLink(), vidya = useVidya(), weak = weakChapters(lines), again = lines.filter((l) => l.status !== 'right').length, tips = losses(lines).slice(weak.length ? 1 : 0);
  return (
    <>
      <Card><Head title={weak.length ? 'Today: start with these chapters' : 'Keep going'}>{vidya && weak.length > 0 && <Link className={buttonClass('plain', true)} href={vidyaLink(`Help me understand ${weak.slice(0, 3).map((s) => s.name).join(', ')}. I got questions about it wrong in an exam.`)}><Sparkles aria-hidden="true" />Ask Vidya</Link>}</Head>
        {weak.length ? <Boxes first={6}>{weak.map((s, i) => <Row key={s.name} href={read(s.subject, s.name)} lead={<b className="step-number">{i + 1}</b>} title={s.name} note={`Read it, then do ${s.wrong + s.left === 1 ? 'the question' : `the ${s.wrong + s.left} questions`} again.`} />)}</Boxes> : <p>There is no weak chapter in this exam. Take the next one a little faster.</p>}</Card>
      {again > 0 && <Card><Head title="This week" /><p>Do the {again === 1 ? 'question' : `${again} questions`} you did not get right once more, without looking at the answers.</p><div className="card-actions"><Link href={here('questions', lines.some((l) => l.status === 'wrong') ? '&show=wrong' : '&show=left')} className={buttonClass('plain')}>See them</Link></div></Card>}
      {tips.length > 0 && <Card><Head title="In the next exam" /><Points items={tips.map((t) => t.help)} /></Card>}
    </>
  );
}

const WHY: Record<string, string> = { time: 'The time was over, so your exam was handed in by itself.', screen: 'You left the full screen 5 times, so your exam was handed in.', closed: 'You could not go on with this exam. The answers that were saved are handed in.' };
const TABS: Record<string, { text: string; view: (v: View) => ReactNode }> = {
  '': { text: 'Result', view: Overview }, report: { text: 'Good and weak', view: ReportTab }, questions: { text: 'All answers', view: Questions }, topics: { text: 'Chapters', view: Topics },
  timing: { text: 'Time', view: Timing }, insights: { text: 'How you worked', view: Insights }, advanced: { text: 'All numbers', view: Advanced }, plan: { text: 'What next', view: Plan },
};

export default function ExamResult() {
  const query = new URLSearchParams(useSearch()), exam = query.get('exam') ?? '', id = query.get('result') ?? '', tab = TABS[query.get('tab') ?? ''] ? query.get('tab') ?? '' : '', [, go] = useLocation();
  const { data: review, error, isError, refetch } = useData<Review>(`/api/student/exam-results/${exam}/review?resultId=${id}`, { enabled: Boolean(exam), retry: 1 }), results = useResults().data, ranks = useRanks().data, exams = useExams().data;
  const lines = useMemo(() => (review ? paperLines(review) : []), [review]);
  const taken = useMemo(() => examLists(exams ?? [], results ?? [], ranks ?? []).done.find((d) => d.examId === exam), [exams, results, ranks, exam]);
  const back = <Link href="/student-exams" className={buttonClass('plain')}><ArrowLeft aria-hidden="true" />All exams</Link>;
  if (!review) {
    const gone = !exam || (error as { status?: number } | null)?.status === 404;
    return <Sheet actions={back}><Card>{gone ? <Empty picture="paper" title="This result is not there" text="Open it again from your exams." /> : isError ? <Failed what="The result" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the result" />}</Card></Sheet>;
  }
  const why = WHY[query.get('why') ?? ''];
  const { result } = review, here = (t: string, more = '') => `/student/exam-result?exam=${exam}&result=${result._id}${t && `&tab=${t}`}${more}`, View = TABS[tab].view;
  return (
    <Sheet title={examTitle(result.examTitle)} note={`Handed in on ${format(new Date(result.completedAt), 'd MMMM, h:mm aaa')}`} actions={<>{taken?.again && <Link href={`/student/exam?id=${exam}`} className={buttonClass()}>Try again, {plural(taken.left, 'try', 'tries')} left</Link>}{back}</>}>
      {why && <p className="exam-note tone-info" role="status">{why}</p>}
      {taken && taken.tries.length > 1 && <div className="filter"><Select label="Which try" options={taken.tries.map((t, i) => ({ value: t._id, label: `Try ${taken.tries.length - i}: ${t.obtainedMarks} of ${t.totalMarks} marks`, note: format(new Date(t.completedAt), 'd MMM, h:mm aaa') }))} value={result._id} onChange={(v) => go(`/student/exam-result?exam=${exam}&result=${v}${tab && `&tab=${tab}`}`)} /></div>}
      <Tabs label="Parts of the result" items={Object.entries(TABS).map(([t, { text }]) => ({ text, href: here(t), here: t === tab }))} />
      <View key={result._id} review={review} lines={lines} taken={taken} here={here} />
    </Sheet>
  );
}
