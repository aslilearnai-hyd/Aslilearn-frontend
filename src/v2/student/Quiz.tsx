import { useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, ExternalLink, Grid2X2, Play as Start, RotateCcw, Send } from 'lucide-react';
import { Link, Redirect, useLocation, useParams } from 'wouter';
import { ApiError, api, useApi } from '../data/api';
import { Button, buttonClass, Card, Head, Meter, Stats } from '../kit/basics';
import { Window } from '../kit/Overlay';
import { useWidth } from '../kit/room';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { isGiven, type Answers, type Question } from '../shared/question';
import { clock } from './exam-rules';
import { Middle } from './Middle';
import { Numbers } from './Numbers';
import { paperLines, type Attempt } from './paper';
import { Asked, Choose } from '../shared/QuestionView';
import { SolvedCard } from './SolvedCard';
import { reviewPath } from './QuizStreak';
import { fromClass, type ClassQuestion } from '../shared/class-quiz';
import { fromBank, inPlace, type BankQuestion } from './quiz-rules';
import { Score } from './Score';

const LIST = '/iq-rank-boost-subjects';
const All = () => <Link href={LIST} className={buttonClass('plain')}><ArrowLeft aria-hidden="true" />All quizzes</Link>;

/** One quiz, whoever made it. `send` gives the answers to the server and says in words what they were worth, if the server marks them. */
type Play = { title: string; note?: string; questions: Question[]; minutes?: number; send: (answers: Answers, seconds: number) => Promise<string | void> };

/** Seconds that are left, by the clock of the device. Without a limit: none. */
function useClock(minutes: number | undefined, running: boolean) {
  const [left, setLeft] = useState((minutes ?? 0) * 60), from = useRef(0);
  useEffect(() => {
    if (!running) return;
    from.current = Date.now();
    const tick = () => setLeft((minutes ?? 0) * 60 - (Date.now() - from.current) / 1000), t = setInterval(tick, 1000);
    tick(); return () => clearInterval(t);
  }, [running, minutes]);
  return { left, over: running && minutes !== undefined && left <= 0, spent: () => Math.round((Date.now() - from.current) / 1000) };
}

function Taking({ play: { title, questions, minutes, send }, onDone }: { play: Play; onDone: (answers: Answers, worth?: string) => void }) {
  const [answers, setAnswers] = useState<Answers>({}), [at, setAt] = useState(0), [all, setAll] = useState(false), [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const [box, width] = useWidth<HTMLDivElement>(), beside = width >= 60 && questions.length > 1, heading = useRef<HTMLHeadingElement>(null);
  const time = useClock(minutes, true), q = questions[at], n = questions.length, given = questions.filter((x) => isGiven(answers[x._id])).length, last = at === n - 1;
  const handIn = async () => {
    if (busy) return;
    setAsk(false); setBusy(true); setProblem('');
    try { onDone(answers, (await send(answers, time.spent())) ?? undefined); }
    catch (e) { setProblem(e instanceof ApiError ? e.message : 'The answers did not arrive. Check your internet connection, then try again.'); setBusy(false); }
  };
  const once = useRef(false);
  useEffect(() => { if (time.over && !once.current) { once.current = true; void handIn(); } });
  const pick = (to: number) => { setAt(to); setAll(false); window.scrollTo(0, 0); heading.current?.focus({ preventScroll: true }); };
  const numbers = <Numbers questions={questions} answers={answers} at={at} onPick={pick} />, locked = busy || time.over;
  return (
    <div ref={box} className={`exam ${beside ? 'exam-beside' : ''}`}>
      <header className="exam-bar">
        <div><h1>{title}</h1><p className="soft">{given} of {n} answered</p></div>
        {minutes ? <p className={`exam-clock tone-${time.left <= 60 ? 'warn' : 'info'}`} role="timer">{clock(time.left)}</p> : <span />}
        <Button icon={Send} busy={busy} onClick={() => (given === n || time.over ? void handIn() : setAsk(true))}>Hand in</Button>
        <Meter value={(given / n) * 100} label="Answered questions" />
      </header>
      {problem && <div className="exam-note tone-bad" role="alert"><p>{problem}</p><Button small onClick={() => void handIn()}>Try again</Button></div>}
      <div className="exam-room">
        <Card className="exam-question">
          <div className="exam-top"><h2 ref={heading} tabIndex={-1}>Question {at + 1} <small>of {n}</small></h2></div>
          <Asked q={q} /><Choose q={q} answer={answers[q._id]} locked={locked} onAnswer={(a) => setAnswers({ ...answers, [q._id]: a })} />
        </Card>
        {beside && <Card className="exam-side"><h2>All questions</h2>{numbers}</Card>}
      </div>
      <nav className="exam-steps" aria-label="Questions">
        <Button look="plain" icon={ArrowLeft} disabled={at === 0} onClick={() => pick(at - 1)}>Back</Button>
        {!beside && n > 1 && <Button look="plain" icon={Grid2X2} onClick={() => setAll(true)}>{at + 1} of {n}</Button>}
        {last ? <Button disabled={busy} onClick={() => (given === n ? void handIn() : setAsk(true))}>Finish</Button> : <Button onClick={() => pick(at + 1)}>Next<ArrowRight aria-hidden="true" /></Button>}
      </nav>
      <Window open={all} onOpenChange={setAll} title="All questions">{numbers}</Window>
      <Window open={ask && !time.over} onOpenChange={setAsk} title="Hand in your quiz?" note={`${plural(n - given, 'question is', 'questions are')} still open.`} footer={<><Button look="plain" onClick={() => setAsk(false)}>Go on with the quiz</Button><Button icon={Send} onClick={() => void handIn()}>Hand in</Button></>}>
        <p>After you hand in, you see the right answers.</p>
      </Window>
    </div>
  );
}

/** Start, answer, result. The result of a daily quiz has its own address; the server keeps no answers of the others, so theirs shows here, once. */
function Quiz({ play, onDone, again }: { play: Play; onDone?: () => void; again: boolean }) {
  const [step, setStep] = useState<'intro' | 'taking' | 'done'>('intro'), [end, setEnd] = useState<{ answers: Answers; worth?: string }>();
  const lines = useMemo(() => (end ? paperLines({ questions: play.questions, result: { answers: end.answers } as unknown as Attempt }) : []), [end, play.questions]), n = play.questions.length;
  useEffect(() => { document.title = `${play.title}, AsliLearn.ai`; }, [play.title]);
  useEffect(() => { window.scrollTo(0, 0); }, [step]);
  if (step === 'taking') return <Taking play={play} onDone={(answers, worth) => { if (onDone) return onDone(); setEnd({ answers, worth }); setStep('done'); }} />;
  if (step === 'done') {
    const count = (s: string) => lines.filter((l) => l.status === s).length, right = count('right');
    return (
      <div className="exam-intro quiz-done">
        <header><All /><h1>{play.title}</h1></header>
        <Score percent={(right / n) * 100} title={`${right} of ${n} right`} action={again && <Button look="plain" icon={RotateCcw} onClick={() => setStep('taking')}>Try again</Button>}>
          <p>{[count('wrong') && `${count('wrong')} wrong`, count('left') && `${count('left')} left out`].filter(Boolean).join(', ') || 'Every answer is right. Well done.'}</p>{end?.worth && <p>{end.worth}</p>}
        </Score>
        {lines.map((l) => <SolvedCard key={l.q._id} line={l} />)}
      </div>
    );
  }
  return (
    <div className="exam-intro">
      <header><All /><h1>{play.title}</h1>{play.note && <p className="soft">{play.note}</p>}</header>
      <Stats items={[{ value: String(n), title: 'Questions', note: 'One after the other', picture: 'bulb' }, { value: play.minutes ? `${play.minutes} min` : 'No limit', title: 'Time', note: play.minutes ? 'The clock starts with you' : 'Take your time', picture: 'clock' }]} />
      <Card><Head title="Before you start" /><ul className="rules"><li>You can go back and change an answer until you hand in.</li><li>After that you see your score, the right answers and why.</li>{play.minutes ? <li>When the time is over, your quiz is handed in by itself.</li> : null}<li>{again ? 'You can take this quiz again.' : 'You can take the daily quiz once a day.'}</li></ul></Card>
      <div className="exam-start"><Button icon={Start} onClick={() => setStep('taking')}>Start quiz</Button></div>
    </div>
  );
}

/** What every quiz shows while it loads, when it is gone and when it is empty. */
function Waiting({ query: { isError, error, refetch }, empty }: { query: { isError: boolean; error: Error | null; refetch: () => unknown }; empty?: boolean }) {
  const status = (error as ApiError | null)?.status;
  if (empty) return <Middle title="Quiz"><Empty picture="bulb" title="This quiz has no questions yet" text="Try it again later."><All /></Empty></Middle>;
  if (isError && status && status < 500) return <Middle title="Quiz"><Empty picture="bulb" title="This quiz cannot be opened" text={error!.message}><All /></Empty></Middle>;
  return <Middle title="Quiz">{isError ? <Failed what="The quiz" onRetry={() => void refetch()} /> : <Loading label="Loading the quiz" />}</Middle>;
}
const ONCE = { staleTime: Infinity, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false, retry: 1 } as const; // new questions in the middle of a quiz would mix up the answers

/** What is known about quizzes is old after one: the streak, the lists, the tasks of today. */
function useNews() {
  const client = useQueryClient();
  return () => void client.invalidateQueries({ predicate: (q) => /^\/api\/student\/(daily-quiz|iq-rank-quiz|dashboard|quizzes)/.test(String(q.queryKey[1] ?? '')) });
}

/** A quiz of the quiz bank. The daily one can be done once a day. */
export default function BankQuiz() {
  const { id } = useParams<{ id: string }>(), [, go] = useLocation(), news = useNews();
  const query = useApi<{ data: BankQuestion[]; quiz: { title?: string; subject?: { _id: string; name?: string } | null }; daily?: { dateKey: string; completed: boolean } }>(`/api/student/iq-rank-questions?quizId=${id}`, ONCE), { data } = query;
  const play = useMemo((): Play | undefined => {
    if (!data) return;
    const questions = data.data.map(fromBank), { quiz } = data;
    return {
      title: quiz.title || 'Quiz', note: quiz.subject?.name, questions,
      send: async (answers) => {
        const lines = paperLines({ questions, result: { answers } as unknown as Attempt }), count = (s: string) => lines.filter((l) => l.status === s).length, right = count('right');
        try {
          await api('/api/student/iq-rank-quiz-result', { method: 'POST', body: { quizId: id, subjectId: quiz.subject?._id, totalQuestions: questions.length, correctAnswers: right, incorrectAnswers: count('wrong'), unattempted: count('left'), score: Math.round((right / questions.length) * 100), answers } });
        } catch (e) { if (!(data.daily && (e as ApiError).status === 409)) throw e; } // done already today, perhaps on another device: that result counts, and it shows next
        news();
      },
    };
  }, [data, id]);
  if (!play || !play.questions.length) return <Waiting query={query} empty={Boolean(play)} />;
  if (data!.daily?.completed) return <Redirect to={reviewPath(data!.daily.dateKey)} replace />;
  return <Quiz key={id} play={play} again={!data!.daily} onDone={data!.daily && (() => go(reviewPath(data!.daily!.dateKey), { replace: true }))} />;
}

/** A quiz that a teacher or the school gave to the class. The server marks it. */
export function ClassQuiz() {
  const { id } = useParams<{ id: string }>(), news = useNews();
  const query = useApi<{ data: { title: string; description?: string; duration?: number; questions?: ClassQuestion[]; driveLink?: string } }>(`/api/student/quizzes/${id}`, ONCE), quiz = query.data?.data;
  const play = useMemo((): Play | undefined => {
    if (!quiz) return;
    const questions = (quiz.questions ?? []).map(fromClass);
    return {
      title: quiz.title, note: quiz.description, questions, minutes: quiz.duration || undefined,
      send: async (answers, timeTaken) => {
        const { data } = await api<{ data: { score: number | null; totalPoints: number } }>(`/api/student/quizzes/${id}/submit`, { method: 'POST', body: { answers: inPlace(questions, answers), timeTaken } });
        news();
        return data.score === null ? undefined : `${data.score} of ${plural(data.totalPoints, 'point')}. Your teacher sees this score.`;
      },
    };
  }, [quiz, id]);
  if (quiz?.driveLink && !quiz.questions?.length) return <Middle title="Quiz"><Empty picture="bulb" title={quiz.title} text={quiz.description || 'This quiz is on another website.'}><a className={buttonClass()} href={quiz.driveLink} target="_blank" rel="noopener noreferrer">Open the quiz<ExternalLink aria-hidden="true" /></a><All /></Empty></Middle>;
  if (!play || !play.questions.length) return <Waiting query={query} empty={Boolean(play)} />;
  return <Quiz key={id} play={play} again />;
}
