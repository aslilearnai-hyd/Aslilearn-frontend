import { useMemo, useState } from 'react';
import { Check, Presentation, X } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Avatar, Boxes, Button, buttonClass, Card, Chip, Head, Row, Stats } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Segment } from '../kit/Field';
import { MathText } from '../kit/MathText';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectIcon } from '../kit/Thing';
import { dayWords, type Tone } from '../lib/dates';
import { plural, spent } from '../lib/text';
import { stateOf, subjectName, type Exam } from './exam';
import { bySubject, counted, hardFirst, paperOf, review, share, trap, type Analytics, type Report, type Told } from './exam-review';
import { LETTERS } from './question';
import { Asked } from './QuestionView';
import { SolvedCard } from './SolvedCard';
import './exam-review.css';
import './office.css';

const STEP = 20, percent = (n: number | null) => (n === null ? '–' : `${Math.round(n)}%`);
const toneOf = (right: number): Tone => (right >= 70 ? 'ok' : right >= 40 ? 'warn' : 'bad');

/** Every answer with how many chose it. The right one stands out. */
export function Picks({ of: { q, picks } }: { of: Told }) {
  return (
    <ul className="choices choices-solved picked">
      {picks.map((p, i) => (
        <li key={i} className={p.right ? 'is-right' : p.names.length ? 'is-wrong' : ''}>
          {q.options?.length ? <b aria-hidden="true">{LETTERS[i]}</b> : null}<MathText text={p.text} subject={q.subject} />
          <span className="picked-end">
            {p.right && <small><Check aria-hidden="true" />Right answer</small>}
            <small>{!p.right && p.names.length > 0 && <X aria-hidden="true" />}{plural(p.names.length, 'student')}</small>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** One question and how the class did in it. */
export function ToldCard({ told }: { told: Told }) {
  const { n, q, right, wrong, left } = told, all = right.length + wrong.length + left.length, most = trap(told), good = share(told);
  const lists = ([['Right', right], ['Wrong', wrong], ['Left out', left]] as const).filter(([, names]) => names.length);
  return (
    <Card className="solved">
      <Head title={`Question ${n}`} note={q.chapter || undefined}>{all > 0 && <Chip tone={toneOf(good)}>{right.length} of {all} right</Chip>}</Head>
      <Asked q={q} />
      <Picks of={told} />
      {!q.options?.length && String(q.correctAnswer ?? '') && !told.picks.some((p) => p.right) && <p className="soft">Right answer: <b>{String(q.correctAnswer)}</b></p>}
      {most && (
        <div className="why"><h3>Most chosen wrong answer</h3>
          <p><MathText text={most.text} subject={q.subject} />, by {plural(most.names.length, 'student')}: {most.names.slice(0, 6).join(', ')}
            {most.names.length > 6 && ` and ${most.names.length - 6} more`}</p></div>
      )}
      {lists.length > 0 && (
        <details className="names"><summary>Who was right and who was not</summary>
          <dl>{lists.map(([title, names]) => <div key={title}><dt>{title} ({names.length})</dt><dd>{names.join(', ')}</dd></div>)}</dl></details>
      )}
    </Card>
  );
}

/** All questions, the hardest first. */
export function Questions({ all, order: words = 'As in the paper' }: { all: Told[]; order?: string }) {
  const [order, setOrder] = useState<'hard' | 'paper'>('hard'), [shown, setShown] = useState(STEP), list = order === 'hard' ? hardFirst(all) : all;
  return <>
    <div className="find-line"><Segment label="Order" value={order} onChange={setOrder}
      options={[{ value: 'hard', label: 'Hardest first' }, { value: 'paper', label: words }]} /></div>
    {list.slice(0, shown).map((t) => <ToldCard key={t.n} told={t} />)}
    {list.length > shown && <div className="card-actions"><Button look="plain" onClick={() => setShown(shown + STEP)}>Show more questions</Button></div>}
  </>;
}

/** Where the class is strong and weak, when the paper has several subjects. */
function Subjects({ of }: { of: Told[] }) {
  const all = bySubject(of);
  if (all.length < 2) return null;
  return <Card><Head title="Subjects" note="Right answers of everybody who wrote it." />
    <Boxes>{all.map((s) => <Row key={s.name} lead={<SubjectIcon name={subjectName(s.name)} />} title={subjectName(s.name)} note={plural(s.questions, 'question')}><Chip tone={toneOf(s.right)}>{s.right}% right</Chip></Row>)}</Boxes></Card>;
}

function Students({ sat, absent, open }: { sat: Report[]; absent: Report[]; open?: (id: string) => string }) {
  return <>
    <Card>
      <Head title="Who wrote it" note="The best try of each student counts." />
      <DataTable<Report> label="Results" rows={sat} rowKey={(r) => r.studentId}
        empty={<Empty picture="paper" title="Nobody wrote it yet" text="After the first student hands in, the marks show here." />} columns={[
          { key: 'name', head: 'Student', sort: (r) => r.name, cell: (r) => {
            const body = <><Avatar name={r.name} /><span><b>{r.name}</b>{open && <small>See the paper</small>}</span></>;
            return open ? <Link href={open(r.studentId)} className="person">{body}</Link> : <span className="person">{body}</span>;
          } },
          { key: 'marks', head: 'Marks', sort: (r) => r.percentage, cell: (r) => `${r.score ?? '–'} of ${r.totalMarks ?? '–'} (${percent(r.percentage)})` },
          { key: 'right', head: 'Right', sort: (r) => r.correctAnswers, cell: (r) => r.correctAnswers },
          { key: 'wrong', head: 'Wrong', sort: (r) => r.wrongAnswers, cell: (r) => r.wrongAnswers },
          { key: 'left', head: 'Left out', wideOnly: true, sort: (r) => r.unattempted, cell: (r) => r.unattempted },
          { key: 'time', head: 'Time', wideOnly: true, sort: (r) => r.timeTaken, cell: (r) => (r.timeTaken ? spent(r.timeTaken) : '–') },
        ]} />
    </Card>
    {absent.length > 0 && (
      <Card><Head title="Did not write it" note={plural(absent.length, 'student')} />
        <Boxes>{absent.map((r) => <Row key={r.studentId} lead={<Avatar name={r.name} />} title={r.name} />)}</Boxes></Card>
    )}
  </>;
}

function Paper({ of: r, title, questions, back }: { of: Report; title: string; questions: Analytics['questions']; back: string }) {
  const lines = paperOf(questions, r), [shown, setShown] = useState(STEP);
  return (
    <Sheet title={r.name} note={title} back={[back, 'All students of this exam']}>
      <Stats items={[
        { value: percent(r.percentage), title: 'Marks', note: `${r.score ?? 0} of ${r.totalMarks ?? 0}`, picture: 'chart' },
        { value: String(r.correctAnswers), title: 'Right', note: `of ${plural(r.totalQuestions, 'question')}`, picture: 'certificate' },
        { value: String(r.wrongAnswers), title: 'Wrong', note: `${r.unattempted} left out`, picture: 'notebook' },
        { value: r.timeTaken ? spent(r.timeTaken) : '–', title: 'Time', note: dayWords(r.completedAt, 'Day not known'), picture: 'clock' },
      ]} />
      <NoPictures />
      {lines.slice(0, shown).map((l) => <SolvedCard key={l.n} line={l} own="Chosen" />)}
      {lines.length > shown && <div className="card-actions"><Button look="plain" onClick={() => setShown(shown + STEP)}>Show more questions</Button></div>}
    </Sheet>
  );
}

/** The numbers of one exam, only of those who count (`counted`). */
export function useAnalytics(url: string, who: Who) {
  const q = useData<Analytics>(url), { data } = q;
  return { ...q, all: useMemo(() => data && review({ ...data, studentReports: data.studentReports.filter(who) }), [data, who]) };
}
export type Who = ReturnType<typeof counted>;
/** The server does not say which question had one. */
export const NoPictures = () => <p className="soft">Pictures, and texts that belong to several questions, are only on the paper of the students.</p>;

/**
 * How a class did in one exam: each question, each student, and the paper of one student.
 * The right answers wait until the exam is over. `list`: the way back, with the filters. `extra`: a choice of the class. `discuss`: there is a page for the screen of the classroom.
 */
export function ExamReview({ exam, url, who, here, list, extra, discuss }: { exam: Exam; url: string; who: Who; here: string; list: string; extra?: React.ReactNode; discuss?: boolean }) {
  const { data, all, isError, refetch } = useAnalytics(url, who), q = new URLSearchParams(useSearch()), [, go] = useLocation();
  const state = stateOf(exam), over = state === 'over';
  const to = (more: Record<string, string>) => {
    const next = new URLSearchParams(q);
    Object.entries(more).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    return `${here}${next.size ? `?${next}` : ''}`;
  };
  const one = over && all?.sat.find((r) => r.studentId === q.get('student')), show = over && q.get('show') !== 'students' ? 'questions' : 'students';
  if (one && data) return <Paper key={one.studentId} of={one} title={exam.title} questions={data.questions} back={to({ student: '', show: 'students' })} />;
  const marks = all?.sat.map((r) => r.percentage ?? 0) ?? [], mean = marks.length ? marks.reduce((a, b) => a + b, 0) / marks.length : null;
  return (
    <Sheet title={exam.title} back={[list, 'Exams']} note={[plural(exam.totalQuestions, 'question'), plural(exam.totalMarks, 'mark'), `${dayWords(exam.startDate)} to ${dayWords(exam.endDate)}`].join(', ')}
      actions={discuss && over && data?.questions.length ? (
        <Link href={`${here}/discuss${q.get('class') ? `?class=${q.get('class')}` : ''}`} className={buttonClass()}><Presentation aria-hidden="true" />Discuss with the class</Link>
      ) : undefined}>
      {extra}
      {!all ? <Card>{isError ? <Failed what="The results" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the results" />}</Card>
        : state === 'coming' ? <Card><Empty picture="calendar" title={`It starts on ${dayWords(exam.startDate)}`} text="The results show here when students hand in." /></Card> : <>
          <Stats items={[
            { value: `${all.sat.length} of ${all.sat.length + all.absent.length}`, title: 'Wrote it', note: over ? 'The exam is over' : `Open until ${dayWords(exam.endDate)}`, picture: 'people' },
            { value: percent(mean), title: 'Average', note: 'Of those who wrote it', picture: 'chart' },
            { value: marks.length ? percent(Math.max(...marks)) : '–', title: 'Best', note: marks.length ? `Lowest ${percent(Math.min(...marks))}` : 'No marks yet', picture: 'trophy' },
          ]} />
          {!over ? <Card role="status"><p>The questions and the right answers show here when the exam is over, after {dayWords(exam.endDate)}.</p></Card>
            : <Segment label="What to show" value={show} onChange={(v) => go(to({ show: v === 'students' ? v : '' }), { replace: true })}
                options={[{ value: 'questions', label: `Questions (${all.questions.length})` }, { value: 'students', label: `Students (${all.sat.length})` }]} />}
          {show === 'students' ? <Students sat={all.sat} absent={all.absent} open={over ? (student) => to({ student }) : undefined} />
            : all.sat.length ? <><Subjects of={all.questions} /><NoPictures /><Questions all={all.questions} /></>
            : <Card><Empty picture="paper" title="Nobody wrote this exam" text="So there is nothing to say about its questions." /></Card>}
        </>}
    </Sheet>
  );
}
