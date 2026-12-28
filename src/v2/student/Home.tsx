import { lessonsBySubject } from '../shared/lesson';
import { useEffect, useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useSearch } from 'wouter';
import { updateStudyTime } from '@/utils/studyTimeTracker';
import { api, useData } from '../data/api';
import { className, useUser } from '../data/session';
import { open } from '../frame/access';
import { Boxes, Button, buttonClass, Card, Chip, Head, Row, Stats, Tabs, Tiles } from '../kit/basics';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectTile } from '../kit/SubjectTile';
import { Thing } from '../kit/Thing';
import { VidyaOrb } from '../kit/VidyaOrb';
import { dueLabel } from '../lib/dates';
import { plural, studyTime } from '../lib/text';
import { Hero } from '../shared/Hero';
import { TrialDays } from '../shared/TrialLeft';
import { WeeklyReport } from '../shared/WeeklyReport';
import { LIBRARY, useFinished, useLibrary, useNextTasks, useSavedProgress, type Library } from './data';
import { StudyCalendar } from './StudyCalendar';
import { StudyPlan } from './StudyPlan';
import { toneOf } from './paper';
import { dueSoon, efficiency, overall, PICTURE, progressToSave, subjectProgress, type SubjectProgress, type Task } from './rules';
import { Doors, type DoorTo } from '../shared/Doors';
import { Remarks, RiskReports } from './FromSchool';
import { Continue } from './LessonRow';
import { QuizStreak } from './QuizStreak';
import './home.css';

/** Minutes studied. The server and this browser both count; the higher one is newer. */
function useStudyTime() {
  const { data, isSuccess } = useData<{ today: number; thisWeek: number }>('/api/student/session-time');
  const [here, setHere] = useState(updateStudyTime);
  useEffect(() => { const t = setInterval(() => setHere(updateStudyTime()), 30_000); return () => clearInterval(t); }, []);
  const today = Math.max(data?.today ?? 0, here.today);
  const week = Math.max(data?.thisWeek ?? 0, here.thisWeek, today);
  const text = (minutes: number) => (isSuccess || minutes ? studyTime(minutes) : '–'); // no answer yet is not 0
  return { today: text(today), week: text(week) };
}

/** Greeting on the left, the next task on a white card, the two after it as steps. */
function NextTask({ tasks, loading, failed, onRetry }: { tasks: Task[]; loading: boolean; failed: boolean; onRetry: () => void }) {
  const user = useUser();
  const [first, ...rest] = tasks;
  const known = !loading && !failed;
  const learn = open({ feature: 'Learning Paths' }, user), vidya = open({ feature: 'Vidya AI' }, user);
  return (
    <Hero place={className(user)} line={known ? (tasks.length ? `${plural(tasks.length, 'thing')} to do` : 'Nothing is due') : ''} steps={<>
      {rest.slice(0, 2).map((t, i) => <li key={t.id}><Link href={t.path}><i aria-hidden="true">{i + 2}</i><span><b>{t.title}</b><small>{t.mark.text}</small></span></Link></li>)}
      {vidya && <li><Link href="/ai-tutor"><VidyaOrb /><b>Ask Vidya AI</b></Link></li>}
    </>}>
        {loading ? <Loading rows={2} label="Loading what is next" /> : first ? (
          <>
            <div className="hero-task"><Thing name={PICTURE[first.kind]} tone={first.mark.tone} /><div><p className="soft">Next up</p><h2>{first.title}</h2><p className="soft">{first.kind === first.note ? first.note : `${first.kind}, ${first.note}`}</p></div></div>
            <Chip tone={first.mark.tone}>{first.mark.text}</Chip>
            <div className="hero-actions"><Link href={first.path} className={buttonClass()}>{first.action}</Link>{learn && <Link href="/learning-paths" className={buttonClass('plain')}>Continue learning</Link>}</div>
          </>
        ) : failed ? <Failed what="Your work" onRetry={onRetry} /> : (
          <>
            <div className="hero-task"><Thing name="trophy" tone="ok" /><div><h2>All work is done</h2><p className="soft">Read the next chapter, or practise something new.</p></div></div>
            {learn && <div className="hero-actions"><Link href="/learning-paths" className={buttonClass()}>Continue learning</Link></div>}
          </>
        )}
    </Hero>
  );
}

const STUDY: DoorTo[] = [
  { href: '/learning-paths', picture: 'learn', text: 'Chapters, books and notes' },
  { href: '/ai-tools', picture: 'bulb', text: 'Summaries, cards, study guides' },
  { href: '/student-exams', picture: 'practice', text: 'Practice papers and results' },
  { href: '/edu-ott', picture: 'screen', text: 'Lessons and live classes' },
];
const IIT_BOOK: DoorTo = { href: '/pricing', picture: 'books', title: 'Your IIT book', text: 'Choose Alpha, Beta or Gamma' };

type Next = ReturnType<typeof useNextTasks>;

const LATER = 'trialLoginQuizDismissed';
/** On a trial the office may set one quiz that is offered after the sign-in, until it is done or put off. */
function TrialQuiz() {
  const user = useUser(), [, go] = useLocation(), [open, setOpen] = useState(() => sessionStorage.getItem(LATER) !== '1');
  const quiz = useData<{ _id: string; title: string; description?: string }[]>('/api/student/trial-login-quizzes', { enabled: open && Boolean(user.isIndividualAccount) && user.subscriptionStatus !== 'active' && !user.paymentRequired }).data?.[0];
  const later = () => { sessionStorage.setItem(LATER, '1'); setOpen(false); };
  return (
    <Window open={open && Boolean(quiz)} onOpenChange={later} title={quiz?.title ?? ''} note={quiz?.description} footer={<><Button look="plain" onClick={later}>Later</Button><Button onClick={() => { later(); go(`/iq-rank-boost/quiz/${quiz!._id}`); }}>Start quiz</Button></>}>
      <p>A short quiz is waiting for you. You see your score at once.</p>
    </Window>
  );
}

function ForYou({ next, progress }: { next: Next; progress: SubjectProgress[] }) {
  const user = useUser();
  const { subjects, contents, isPending, isError, refetch } = useLibrary();
  const lessons = useMemo(() => lessonsBySubject(subjects, contents), [subjects, contents]);
  return (
    <>
      <Continue />
      {open({ feature: 'Quiz' }, user) && <QuizStreak next={next} />}
      <section aria-labelledby="subjects">
        <div className="head"><h2 id="subjects">Your subjects</h2><Link href="/student/progress" className="link">See progress</Link></div>
        {isPending ? <Card><Loading rows={2} label="Loading your subjects" /></Card>
          : isError ? <Card><Failed what="Your subjects" onRetry={() => void refetch()} /></Card>
          : !subjects.length ? <Card><Empty picture="books" title="No subjects yet" text="Your school adds the subjects of your class. They show here as soon as that is done." /></Card>
          : <Tiles slide className="subjects">{subjects.map((s) => (
              <SubjectTile key={s._id} name={s.name} href={`/subject/${s._id}`} percent={progress.find((p) => p.id === s._id)?.percent} lessons={lessons.get(s._id)!.length} />
            ))}</Tiles>}
      </section>
      <Doors to={STUDY} />
      {user.isIndividualAccount && <Doors to={[IIT_BOOK]} />}
      <StudyPlan />
    </>
  );
}

function Schedule({ next }: { next: Next }) {
  const user = useUser();
  const { work, quizzes } = next;
  const due = useMemo(() => dueSoon(work?.open ?? []), [work]);
  const others = quizzes.filter((q) => !q.daily);
  return (
    <>
      {!user.isIndividualAccount && (
        <Card>
          <Head title="Due this week"><Link href="/student/homework" className="link">See all homework</Link></Head>
          {!work && next.failed ? <Failed what="Your homework" onRetry={next.retry} /> : !work ? <Loading label="Loading your homework" />
            : !due.length ? <Empty picture="trophy" title="Nothing due this week" text={work.done.length ? `You have handed in ${plural(work.done.length, 'piece')} of homework. Well done.` : 'New homework shows here with its last day.'} />
            : <Boxes>{due.map((w) => {
                const label = dueLabel(w.deadline!);
                return <Row key={w._id} lead={<Thing name="notebook" tone={label.tone} />} title={w.title} href={`/student/homework?id=${w._id}`} note={[w.subject?.name, w.chapter].filter(Boolean).join(', ')}><Chip tone={label.tone}>{label.text}</Chip></Row>;
              })}</Boxes>}
        </Card>
      )}
      {others.length > 0 && (
        <Card>
          <Head title="Quizzes"><Link href="/iq-rank-boost-subjects" className="link">See all quizzes</Link></Head>
          <Boxes>{others.slice(0, 4).map((q) => (
            <Row key={q.id} href={q.path} lead={<Thing name="bulb" />} title={q.title} note={[q.subject, q.questions ? plural(q.questions, 'question') : ''].filter(Boolean).join(', ')}>
              {q.percent !== null && <Chip tone={toneOf(q.percent)}>{q.percent}% last time</Chip>}
            </Row>
          ))}</Boxes>
        </Card>
      )}
      <Card><Head title="Study calendar" /><StudyCalendar /></Card>
      {!user.isIndividualAccount && <Doors to={[{ href: '/student/timetable', picture: 'clock', text: 'Your lessons of the week, with rooms and teachers' }]} />}
    </>
  );
}

function Feedback() {
  const alone = useUser().isIndividualAccount;
  return (
    <>
      {alone ? <WeeklyReport role="student" /> : (
        <div className="columns even">
          <div><Remarks /><Doors to={[{ href: '/student/teachers-report', picture: 'chat', text: 'What your class did today, written by your teachers' }]} /></div>
          <WeeklyReport role="student" />
        </div>
      )}
      <RiskReports />
    </>
  );
}

const TABS = { '': 'For you', schedule: 'Schedule & tasks', feedback: 'Progress & feedback' };

export default function Home() {
  const user = useUser();
  const chosen = new URLSearchParams(useSearch()).get('tab') ?? '';
  const tab = Object.keys(TABS).includes(chosen) ? chosen : '';
  const time = useStudyTime();
  const { subjects, contents, isPending, isError } = useLibrary(), { saved, known } = useSavedProgress();
  const { finished, ready: knowsLessons } = useFinished();
  const next = useNextTasks();
  const { results, quizzes } = next;
  const store = useQueryClient();

  const progress = useMemo(() => subjectProgress(results, subjects, contents, finished), [results, subjects, contents, finished]);
  const total = overall(progress);
  const ready = knowsLessons && known && !next.loading && !next.failed && !isPending && !isError; // never save a number made from answers that did not come
  const save = progressToSave(ready, total, saved);
  useEffect(() => {
    if (save === null) return;
    // Teachers and the school office read this number, so it is saved whenever it moves. The answer in memory gets it too, or it would be saved again.
    void api('/api/student/overall-progress', { method: 'POST', body: { overallProgress: save } })
      .then(() => store.setQueryData<Library>(LIBRARY, (old) => old && { ...old, user: { ...old.user, overallProgress: save } }), () => null);
  }, [save, store]);

  const share = efficiency(contents, quizzes, finished.done);
  const percent = (n: number | null) => (ready && n !== null ? `${n}%` : '–');

  return (
    <div className="home">
      <NextTask tasks={next.tasks} loading={next.loading} failed={next.failed} onRetry={next.retry} />
      <TrialDays />
      <Stats items={[
        { value: time.today, title: 'Study time', note: 'Today', picture: 'clock' },
        { value: time.week, title: 'Study time', note: 'Last 7 days', picture: 'calendar' },
        { value: percent(share), title: 'Work finished', note: 'Lessons and quizzes', picture: 'certificate' },
        { value: percent(total), title: 'Overall progress', note: 'Across all subjects', picture: 'chart' },
      ]} />
      {open({ feature: 'Quiz' }, user) && <TrialQuiz />}
      <Tabs label="Parts of Home" items={Object.entries(TABS).map(([id, text]) => ({ text, href: id ? `/dashboard?tab=${id}` : '/dashboard', here: id === tab }))} />
      {tab === 'schedule' ? <Schedule next={next} /> : tab === 'feedback' ? <Feedback /> : <ForYou next={next} progress={progress} />}
    </div>
  );
}
