import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { clearLocalExamDraft, readLocalExamDraft, writeLocalExamDraft } from '@/lib/exam-attempt-draft';
import { api, ApiError } from '../data/api';
import { useUser } from '../data/session';
import { isGiven, type Answer, type Answers, type Question } from '../shared/question';
import { paperSeconds, passed, printOf, resumeFrom, type Draft } from './exam-rules';
import type { Exam } from '../shared/exam';
import { isDone, type Result } from './rules';

/** An exam with its questions, as one student gets it. */
export type Paper = Omit<Exam, 'questions'> & { questions: Question[]; instructions?: string; negativeMarking?: boolean; examWindowMessage?: string | null };

type State = { answers: Answers; marked: number[]; at: number; left: number; times: Record<string, number>; touched: boolean };
type Act = { do: 'load'; state: State } | { do: 'answer'; id: string; answer?: Answer } | { do: 'mark' } | { do: 'go'; at: number } | { do: 'time'; seconds: number; id: string };
const EMPTY: State = { answers: {}, marked: [], at: 0, left: 0, times: {}, touched: false };
function change(s: State, a: Act): State {
  if (a.do === 'load') return a.state;
  if (a.do === 'go') return { ...s, at: a.at };
  if (a.do === 'mark') return { ...s, marked: s.marked.includes(s.at) ? s.marked.filter((n) => n !== s.at) : [...s.marked, s.at] };
  if (a.do === 'time') return { ...s, left: Math.max(0, s.left - a.seconds), times: { ...s.times, [a.id]: (s.times[a.id] ?? 0) + a.seconds } };
  const { [a.id]: _old, ...others } = s.answers;
  return { ...s, touched: true, answers: isGiven(a.answer) ? { ...others, [a.id]: a.answer! } : others };
}

const whole = (times: Record<string, number>) => Object.fromEntries(Object.entries(times).map(([id, s]) => [id, Math.round(s)]));
const SAVE_EVERY = 15_000, SAVE_AFTER = 1200, WAIT_FOR_SAVE = 10_000, WAIT_FOR_SERVER = 45_000;
const RESULTS = '/api/student/exam-results?lite=1';

/** The server heard it and said no. Everything else (no internet, no answer in time, a busy server) leaves open what happened. */
const isRefused = (e: unknown): e is ApiError => e instanceof ApiError && e.status >= 400 && e.status < 500 && ![401, 408, 429].includes(e.status);
const SAFE = 'Your answers are safe on this device. Check your internet connection, then try again.';

/** One exam runs in one tab only: two tabs would overwrite each other. Gives back the way to let go, or null when another tab has it. */
const takeAlone = (name: string) => new Promise<(() => void) | null>((ok) => {
  if (!navigator.locks) { ok(() => undefined); return; }
  void navigator.locks.request(name, { ifAvailable: true }, (lock) => (lock ? new Promise<void>((free) => ok(free)) : ok(null)));
});

type Phase = 'ready' | 'loading' | 'running' | 'sending' | 'stopped' | 'sent';
/** Why an exam was handed in without the student pressing the button. */
export type Why = 'time' | 'screen' | 'closed';
/**
 * One try of one exam. The server and this device both keep the answers, so a power cut or a closed page costs nothing:
 * the clock stands still from the last save. `stopped`: nothing can be answered any more, and handing in has not worked yet.
 */
export function useAttempt(paper: Paper) {
  const user = useUser(), client = useQueryClient(), id = paper._id, full = paperSeconds(paper);
  const [state, act] = useReducer(change, EMPTY), [phase, setPhase] = useState<Phase>('ready');
  const [problem, setProblem] = useState(''), [saved, setSaved] = useState(true), [sent, setSent] = useState<{ id: string; why?: Why }>(), [returns, setReturns] = useState<number>();
  const now = useRef(state); now.current = state;
  const step = useRef(phase); step.current = phase;
  const move = (to: Phase) => { step.current = to; setPhase(to); };
  /** What is known of the server: the draft it keeps, the results from before this try, what was sent without an answer. */
  const known = useRef({ base: null as string | null, before: [] as string[], sent: [] as string[], returns: 1, unsure: false });
  const line = useRef<Promise<unknown>>(Promise.resolve()), waits = useRef(false), letGo = useRef<() => void>();
  const question = paper.questions[state.at];

  const kept = useCallback(() => {
    const s = now.current;
    return { answers: s.answers, flaggedQuestions: s.marked, questionTimings: whole(s.times), currentQuestionIndex: s.at, remainingSeconds: Math.floor(s.left), durationSeconds: full };
  }, [full]);
  const keep = useCallback((unsaved: boolean) => {
    const { base, before, sent: open } = known.current, copy = { ...kept(), base, before, sent: open, unsaved };
    writeLocalExamDraft(id, copy, user._id);
  }, [id, kept, user._id]);

  const put = useCallback(async (keepalive = false) => {
    if (step.current !== 'running') return;
    const body = kept(), k = known.current, print = printOf(body);
    k.sent = [...k.sent, print].slice(-20); keep(true);
    try {
      const { data } = await api<{ data: Draft }>(`/api/student/exams/${id}/attempt-draft`, {
        method: 'PUT', keepalive, signal: keepalive ? undefined : AbortSignal.timeout(WAIT_FOR_SAVE),
        // no answers at all: the server keeps the old ones, unless the student really took them away. On the last return the server wants to hear that it is the last
        body: { ...body, allowEmptyAnswers: now.current.touched, allowAfterResumeLimit: k.returns === 0 },
      });
      k.base = data.lastSavedAt; k.sent = [];
      if (step.current === 'running') { keep(now.current.answers !== body.answers || now.current.marked !== body.flaggedQuestions); setSaved(true); }
    } catch (e) {
      if (step.current !== 'running') return;
      setSaved(false);
      if (isRefused(e)) { setProblem(e.message); move('stopped'); }
    }
  }, [id, keep, kept]);
  /** Saves go one after the other, so an old one never lands on a new one. A page that goes away cannot wait. */
  const save = useCallback((leaving = false) => {
    if (leaving) { void put(true); return; }
    if (waits.current) return;
    waits.current = true;
    line.current = line.current.then(() => { waits.current = false; return put(); });
  }, [put]);

  const freshResults = useCallback(async () => (await client.fetchQuery({ queryKey: ['v2', RESULTS], queryFn: () => api<{ data: Result[] }>(RESULTS), staleTime: 0 })).data, [client]);
  const done = useCallback((result: string, why?: Why) => {
    clearLocalExamDraft(id, user._id); letGo.current?.();
    // what is known about exams is old now: the lists, the results, the ranking, the tasks of today
    void client.invalidateQueries({ predicate: (q) => /^\/api\/student\/(exam|rankings|dashboard)/.test(String(q.queryKey[1] ?? '')) });
    move('sent'); setSent({ id: result, why });
  }, [client, id, user._id]);

  /** `why`: not the student but a rule hands it in. Then, or when nobody knows if it arrived, nothing can be answered any more. */
  const handIn = useCallback(async (why?: Why) => {
    if (step.current === 'sending' || step.current === 'sent') return;
    const from = step.current, k = known.current;
    move('sending'); setProblem(''); keep(true);
    try {
      await line.current; // a save that is still on its way would come after it and look like a new try
      const s = now.current, arrived = k.unsure ? (await freshResults()).find((r) => r.examId === id && !k.before.includes(r._id)) : undefined;
      if (arrived) { done(arrived._id, why); return; }
      const { data } = await api<{ data: { _id: string } }>('/api/student/exam-results', {
        method: 'POST', signal: AbortSignal.timeout(WAIT_FOR_SERVER),
        body: { examId: id, examTitle: paper.title, timeTaken: Math.round(full - s.left), answers: s.answers, questionTimings: whole(s.times) },
      });
      done(data._id, why);
    } catch (e) {
      const no = isRefused(e);
      if (!no) k.unsure = true;
      setProblem(no ? e.message : `It is not sure that your exam arrived. ${SAFE}`);
      move(no && !why && from === 'running' ? 'running' : 'stopped');
    }
  }, [done, freshResults, full, id, keep, paper.title]);

  /** Start, or go on where the last save stands. The server is always asked first: another device may have begun, or finished, this exam. */
  const begin = useCallback(async () => {
    move('loading'); setProblem('');
    const free = await takeAlone(`exam-${user._id}-${id}`);
    if (!free) { setProblem('This exam is open in another tab. Go on there, or close that tab first.'); move('ready'); return; }
    letGo.current = free;
    try {
      const all = await freshResults(), mine = all.filter((r) => r.examId === id);
      if (isDone(paper, mine)) { done(mine[0]._id); return; }
      const got = await api<{ data: Draft | null; forceSubmit?: boolean }>(`/api/student/exams/${id}/attempt-draft`);
      const draft = resumeFrom(got.data, readLocalExamDraft(id, user._id) as Draft | null, all), left = got.data?.resumesRemaining;
      known.current = { base: got.data?.lastSavedAt ?? null, before: mine.map((r) => r._id), sent: [], returns: left ?? 1, unsure: false };
      setReturns(left);
      const last = Math.max(0, paper.questions.length - 1);
      const first = draft ? { answers: draft.answers, marked: draft.flaggedQuestions ?? [], times: draft.questionTimings ?? {}, at: Math.min(last, draft.currentQuestionIndex || 0), left: Math.min(full, Math.max(0, draft.remainingSeconds)), touched: false } : { ...EMPTY, left: full };
      now.current = first; act({ do: 'load', state: first });
      if (got.forceSubmit) { move('stopped'); await handIn('closed'); } else move('running');
    } catch (e) { free(); setProblem(isRefused(e) ? e.message : 'The exam did not start. Check your internet connection, then try again.'); move('ready'); }
  }, [done, freshResults, full, handIn, id, paper, user._id]);
  useEffect(() => () => letGo.current?.(), []);

  const running = phase === 'running';
  const here = question?._id ?? '';
  useEffect(() => { // the clock
    if (!running) return;
    let last = performance.now();
    const tick = setInterval(() => { const t = performance.now(); act({ do: 'time', seconds: passed((t - last) / 1000), id: here }); last = t; }, 1000);
    return () => clearInterval(tick);
  }, [running, here]);
  useEffect(() => { if (running && state.left <= 0) void handIn('time'); }, [running, state.left, handIn]);
  useEffect(() => { // every few seconds, and when the page goes away
    if (!running) return;
    const every = setInterval(() => save(), SAVE_EVERY);
    const hide = () => { if (document.visibilityState === 'hidden') save(true); };
    const leave = () => save(true);
    document.addEventListener('visibilitychange', hide); window.addEventListener('pagehide', leave);
    return () => { clearInterval(every); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', leave); };
  }, [running, save]);
  useEffect(() => { // soon after every change
    if (!running) return;
    const soon = setTimeout(() => save(), SAVE_AFTER);
    return () => clearTimeout(soon);
  }, [running, state.answers, state.marked, state.at, save]);
  useEffect(() => () => save(true), [save]); // another page of the app

  return { state, act, phase, problem, saved, sent, returns, question, begin, handIn };
}
