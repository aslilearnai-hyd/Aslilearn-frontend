import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Bookmark, BookmarkCheck, CloudOff, Grid2X2, Maximize, Play, Send } from 'lucide-react';
import { Link, Redirect, useLocation, useSearch } from 'wouter';
import { useData } from '../data/api';
import { Button, buttonClass, Card, Chip, Head, Meter, Stats } from '../kit/basics';
import { Window } from '../kit/Overlay';
import { useWidth } from '../kit/room';
import { Empty, Failed, Loading } from '../kit/States';
import { plural, spent } from '../lib/text';
import { useResults } from './data';
import { isGiven, kindOf } from '../shared/question';
import { clock, examTitle, parts } from './exam-rules';
import { Middle } from './Middle';
import { Numbers } from './Numbers';
import { Asked, Choose } from '../shared/QuestionView';
import { examState, isDone, mustHandIn } from './rules';
import { useAttempt, type Paper, type Why } from './useAttempt';
import './exams.css';

const LIST = '/student-exams', LEAVES = 5;

type Try = ReturnType<typeof useAttempt>;

/** Before the start: what comes, and the rules. After a break: how much is saved. */
function Intro({ paper, attempt }: { paper: Paper; attempt: Try }) {
  const begun = Boolean(paper.hasInProgressDraft), over = mustHandIn(paper), late = begun && examState(paper, []) === 'over', kinds = [...new Set(paper.questions.map((q) => kindOf(q).name))];
  const own = (paper.instructions ?? '').split('\n').map((l) => l.trim()).filter(Boolean), cut = paper.negativeMarking ?? paper.questions.some((q) => Number(q.negativeMarks) > 0);
  const rules = [
    'Your answers are saved while you work. When the internet stops, go on: they stay on this device.', ...(document.fullscreenEnabled ? [`Do not leave the full screen. After ${LEAVES} times your exam is handed in.`] : []),
    'When the time is over, your exam is handed in by itself.', 'You can change every answer until you hand in.',
  ];
  return (
    <div className="exam-intro">
      <header><Link href={LIST} className={buttonClass('plain')}><ArrowLeft aria-hidden="true" />All exams</Link><h1>{examTitle(paper.title)}</h1></header>
      {begun ? (
        <Card>
          <Head title={late ? 'This exam is closed' : over ? 'Hand in what is saved' : 'You have started this exam'} note={late ? 'You started it, but it was not handed in, and the time for that is over. Ask your teacher.' : over ? 'You cannot go on with this exam, but your saved answers still count.' : `${spent(paper.draftRemainingSeconds ?? 0)} left. The clock stood still while you were away.`} />
          {!over && paper.resumesRemaining !== undefined && <p>{paper.resumesRemaining > 1 ? `You can come back ${paper.resumesRemaining} more times, this one counted.` : 'This is the last time you can come back to it.'}</p>}
        </Card>
      ) : (
        <>
          <Stats items={[
            { value: String(paper.questions.length), title: 'Questions', note: kinds.length > 1 ? `${kinds.length} kinds` : kinds[0], picture: 'paper' }, { value: String(paper.totalMarks), title: 'Marks', note: 'In all', picture: 'trophy' },
            { value: `${paper.duration} min`, title: 'Time', note: `About ${spent((paper.duration * 60) / paper.questions.length)} for each`, picture: 'clock' }, { value: cut ? 'Yes' : 'No', title: 'Marks cut', note: 'For a wrong answer', picture: 'notebook' },
          ]} />
          <Card>
            <Head title="Before you start" />
            <ul className="rules">{[...own, ...rules].map((r) => <li key={r}>{r}</li>)}</ul>
            {kinds.length > 1 && <p className="exam-kinds"><b>In this exam:</b> {kinds.join(', ')}</p>}
          </Card>
        </>
      )}
      {attempt.problem && <p className="problem" role="alert">{attempt.problem}</p>}
      {!late && <div className="exam-start"><Button icon={over ? Send : Play} busy={attempt.phase === 'loading'} onClick={() => { if (!over) void document.documentElement.requestFullscreen?.().catch(() => null); void attempt.begin(); }}>{over ? 'Hand in my answers' : begun ? 'Go on' : 'Start exam'}</Button></div>}
    </div>
  );
}

/** Leaving the full screen is counted; at the last time the exam is handed in. A device that cannot do full screen has no such rule. */
function useFullScreen(running: boolean, handIn: (why: Why) => void) {
  const [left, setLeft] = useState(0), [out, setOut] = useState(false), can = document.fullscreenEnabled;
  useEffect(() => {
    if (!running || !can) return;
    const change = () => { const now = !document.fullscreenElement; setOut(now); if (now) setLeft((n) => n + 1); };
    document.addEventListener('fullscreenchange', change); return () => document.removeEventListener('fullscreenchange', change);
  }, [running, can]);
  useEffect(() => { if (left >= LEAVES) handIn('screen'); }, [left, handIn]);
  useEffect(() => () => { if (document.fullscreenElement) void document.exitFullscreen().catch(() => null); }, []);
  return { left, out, back: () => void document.documentElement.requestFullscreen().catch(() => setOut(false)) };
}

/** Back in the browser asks first, like the button does: to come back is counted. */
function useBackAsks(on: boolean, ask: () => void) {
  const asks = useRef(ask); asks.current = ask;
  useEffect(() => {
    if (!on) return;
    const stay = () => history.pushState(history.state, '', location.href), back = () => { stay(); asks.current(); };
    stay(); window.addEventListener('popstate', back); return () => window.removeEventListener('popstate', back);
  }, [on]);
}

function Taking({ paper, attempt }: { paper: Paper; attempt: Try }) {
  const { state, act, phase, problem, saved, returns, question: q, handIn } = attempt, [, go] = useLocation();
  const [box, width] = useWidth<HTMLDivElement>(), beside = width >= 60;
  const [all, setAll] = useState(false), [ask, setAsk] = useState<'send' | 'leave'>(), title = useRef<HTMLHeadingElement>(null);
  const screen = useFullScreen(phase === 'running', handIn), section = parts(paper.questions).find((p) => state.at >= p.from && state.at <= p.to)?.name;
  const n = paper.questions.length, given = paper.questions.filter((x) => isGiven(state.answers[x._id])).length, last = state.at === n - 1, locked = phase !== 'running', marked = state.marked.includes(state.at);
  useEffect(() => { window.scrollTo(0, 0); title.current?.focus({ preventScroll: true }); }, [state.at]);
  const minutes = Math.ceil(state.left / 60), warn = state.left <= 60 ? 'bad' : state.left <= 300 ? 'warn' : 'info';
  useBackAsks(phase === 'running', () => setAsk('leave'));
  const step = (by: number) => act({ do: 'go', at: state.at + by });
  const numbers = <Numbers questions={paper.questions} answers={state.answers} marked={state.marked} at={state.at} onPick={(at) => { act({ do: 'go', at }); setAll(false); }} />;
  return (
    <div ref={box} className={`exam ${beside ? 'exam-beside' : ''}`} onContextMenu={(e) => e.preventDefault()}>
      <header className="exam-bar">
        <div><h1>{examTitle(paper.title)}</h1><p className={`exam-saved ${saved ? 'soft' : ''}`}><span>{given} of {n} answered</span> <span role="status">{saved ? 'Saved' : <><CloudOff aria-hidden="true" />Kept on this device</>}</span></p></div>
        <p className={`exam-clock tone-${warn}`} role="timer" aria-label={`${minutes === 1 ? '1 minute' : `${minutes} minutes`} left`}>{clock(state.left)}</p>
        <Button look={phase === 'stopped' ? 'main' : 'plain'} icon={Send} busy={phase === 'sending'} onClick={() => (locked ? void handIn() : setAsk('send'))}>Hand in</Button>
        <Meter value={(given / n) * 100} label="Answered questions" />
        {phase === 'stopped' && <p className="exam-note tone-bad" role="alert"><b>{state.left <= 0 ? 'The time is over.' : 'Your exam is not handed in yet.'}</b> {problem}</p>}
      </header>
      <p className="only-readers" role="status">{state.left <= 60 ? 'One minute left' : state.left <= 300 ? 'Five minutes left' : ''}</p>
      <div className="exam-room">
        <Card className="exam-question">
          <div className="exam-top">
            <h2 ref={title} tabIndex={-1}>Question {state.at + 1} <small>of {n}</small></h2>
            <span>{section && <Chip>{section}</Chip>}<Chip tone="ok">{plural(q.marks, 'mark')}</Chip>{Number(q.negativeMarks) > 0 && <Chip tone="warn">−{q.negativeMarks} if wrong</Chip>}</span>
          </div>
          <Asked q={q} />
          <Choose q={q} answer={state.answers[q._id]} locked={locked} onAnswer={(answer) => act({ do: 'answer', id: q._id, answer })} />
          <div className="exam-extra">
            <Button look="quiet" icon={marked ? BookmarkCheck : Bookmark} aria-pressed={marked} disabled={locked} onClick={() => act({ do: 'mark' })}>{marked ? 'Marked' : 'Mark for later'}</Button>
            {isGiven(state.answers[q._id]) && <Button look="quiet" disabled={locked} onClick={() => act({ do: 'answer', id: q._id })}>Clear answer</Button>}
          </div>
        </Card>
        {beside && <Card className="exam-side"><h2>All questions</h2>{numbers}<Button look="quiet" disabled={locked} onClick={() => setAsk('leave')}>Stop and come back later</Button></Card>}
      </div>
      <nav className="exam-steps" aria-label="Questions">
        <Button look="plain" icon={ArrowLeft} disabled={state.at === 0} onClick={() => step(-1)}>Back</Button>
        {!beside && <Button look="plain" icon={Grid2X2} onClick={() => setAll(true)}>{state.at + 1} of {n}</Button>}
        {last ? <Button icon={Send} disabled={locked} onClick={() => setAsk('send')}>Hand in</Button> : <Button onClick={() => step(1)}>Next<ArrowRight aria-hidden="true" /></Button>}
      </nav>
      <Window open={all} onOpenChange={setAll} title="All questions" footer={<Button look="plain" disabled={locked} onClick={() => { setAll(false); setAsk('leave'); }}>Stop and come back later</Button>}>{numbers}</Window>
      <Window open={ask === 'send'} onOpenChange={() => setAsk(undefined)} title="Hand in your exam?" note={given === n ? 'You have answered every question.' : `${plural(n - given, 'question is', 'questions are')} still open.`}
        footer={<><Button look="plain" onClick={() => setAsk(undefined)}>{phase === 'stopped' ? 'Close' : 'Go on with the exam'}</Button><Button icon={Send} busy={phase === 'sending'} onClick={() => void handIn()}>{problem ? 'Try again' : 'Hand in'}</Button></>}>
        {problem ? <p className="problem" role="alert">{problem}</p> : <p>{state.marked.length > 0 && `You marked ${plural(state.marked.length, 'question')} to look at again. `}You have {clock(state.left)} left. After you hand in, nothing can be changed.</p>}
      </Window>
      <Window open={ask === 'leave' && phase === 'running'} onOpenChange={() => setAsk(undefined)} title="Stop for now?" note="Your answers are saved and the clock stands still."
        footer={<><Button look="plain" onClick={() => setAsk(undefined)}>Go on with the exam</Button><Button onClick={() => go(LIST)}>Stop for now</Button></>}>
        <p>{returns === undefined ? 'You can come back to an exam 5 times, and only while it is open.' : returns > 0 ? `You can come back ${plural(returns, 'more time', 'more times')}, and only while the exam is open.` : 'You cannot go on with this exam after that. You can only hand in what is saved.'}</p>
      </Window>
      <Window open={screen.out && screen.left < LEAVES && phase === 'running'} onOpenChange={() => screen.back()} title="You left the full screen" note={`Time ${screen.left} of ${LEAVES}. At ${LEAVES} your exam is handed in.`} footer={<Button icon={Maximize} onClick={screen.back}>Back to the exam</Button>}>
        <p>The clock goes on. Your answers are safe.</p>
      </Window>
    </div>
  );
}

function Attempt({ paper }: { paper: Paper }) {
  const attempt = useAttempt(paper), { phase } = attempt;
  useEffect(() => { document.title = `${examTitle(paper.title)}, AsliLearn.ai`; }, [paper.title]);
  if (phase === 'sent') return <Redirect to={`/student/exam-result?exam=${paper._id}&result=${attempt.sent!.id}${attempt.sent!.why ? `&why=${attempt.sent!.why}` : ''}`} replace />;
  return phase === 'ready' || phase === 'loading' ? <Intro paper={paper} attempt={attempt} /> : <Taking paper={paper} attempt={attempt} />;
}

export default function Exam() {
  const id = new URLSearchParams(useSearch()).get('id') ?? '';
  // asked once, then left alone: a new answer in the middle of an exam would start everything again
  const query = useData<Paper>(`/api/student/exams/${id}`, { enabled: Boolean(id), staleTime: Infinity, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false, retry: 1 }), results = useResults();
  const [paper, setPaper] = useState<Paper>();
  const last = query.data && isDone(query.data, results.data ?? []) ? results.data!.find((r) => r.examId === id) : undefined;
  if (!paper && query.data && results.data && !last) setPaper(query.data);
  if (!paper && last) return <Redirect to={`/student/exam-result?exam=${id}&result=${last._id}`} replace />;
  if (paper) return <Attempt paper={paper} />;
  const status = (query.error as { status?: number } | null)?.status;
  if (query.isError && status && status < 500) return <Middle title="Exam"><Empty picture="paper" title="This exam cannot be opened" text={query.error.message}><Link href={LIST} className={buttonClass('plain')}>All exams</Link></Empty></Middle>;
  if (query.isError || results.isError) return <Middle title="Exam"><Failed what="The exam" onRetry={() => { void query.refetch(); void results.refetch(); }} /></Middle>;
  if (!id) return <Redirect to={LIST} replace />;
  return <Middle title="Exam"><Loading label="Loading the exam" /></Middle>;
}
