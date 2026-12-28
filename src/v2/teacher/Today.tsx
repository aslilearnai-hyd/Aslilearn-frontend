import { format } from 'date-fns';
import { Link, Redirect, useSearch } from 'wouter';
import { useUser } from '../data/session';
import { useReach } from '../frame/reach';
import { Boxes, buttonClass, Card, Head, Row, Stats } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectIcon, Thing } from '../kit/Thing';
import { plural } from '../lib/text';
import { Doors, type DoorTo } from '../shared/Doors';
import { Hero } from '../shared/Hero';
import { clock } from '../shared/timetable';
import { TrialDays } from '../shared/TrialLeft';
import { WeeklyReport } from '../shared/WeeklyReport';
import { NoClass } from './Classes';
import { useClasses, useHomework, useLessons } from './data';
import { isQuiet, lessonNow, longName, newAddress } from './rules';
import { WorkRow } from './WorkRow';

/** The white card on top: the lesson that runs or comes next. */
function NextLesson() {
  const { data, isError, refetch } = useLessons(), lesson = lessonNow(data ?? []), cls = lesson?.classId, reach = useReach();
  if (!data) return isError ? <Failed what="Your lessons" onRetry={() => void refetch()} /> : <Loading rows={2} label="Loading your lessons" />;
  if (!lesson) {
    return <>
      <div className="hero-task">
        <Thing name="clock" />
        <div>
          <h2>{data.length ? 'No more lessons today' : 'No lessons in the timetable today'}</h2>
          <p className="soft">Get something ready for your classes.</p>
        </div>
      </div>
      {reach('/teacher/homework/new') && (
        <div className="hero-actions"><Link href="/teacher/homework/new" className={buttonClass()}>Give homework</Link></div>
      )}
    </>;
  }
  const name = lesson.subjectId?.name ?? lesson.sessionType, now = lesson.startTime.padStart(5, '0') <= format(new Date(), 'HH:mm');
  return <>
    <div className="hero-task">
      <SubjectIcon name={name} />
      <div>
        <p className="soft">{now ? 'Running now' : 'Next lesson'}</p>
        <h2>{[cls && longName(cls), name].filter(Boolean).join(', ')}</h2>
        <p className="soft">{[`${clock(lesson.startTime)} to ${clock(lesson.endTime)}`, lesson.room].filter(Boolean).join(', ')}</p>
      </div>
    </div>
    {cls && <div className="hero-actions">
      {reach('/teacher/classes') && <Link href={`/teacher/classes/${cls._id}`} className={buttonClass()}>Open the class</Link>}
      {reach('/teacher/timetable') && <Link href="/teacher/timetable" className={buttonClass('plain')}>Timetable</Link>}
    </div>}
  </>;
}

function Homework() {
  const { work, failed, retry } = useHomework(), mine = work?.filter((w) => w.mine && w.open) ?? [];
  return (
    <Card>
      <Head title="Homework you gave" note="Open until the last day"><Link href="/teacher/homework" className="link">See all homework</Link></Head>
      {!work ? (failed ? <Failed what="Your homework" onRetry={retry} /> : <Loading label="Loading your homework" />)
        : !mine.length ? <Empty picture="notebook" title="No open homework" text="What you give shows here until its last day." />
        : <Boxes>{mine.map((w) => <WorkRow key={w._id} work={w} />)}</Boxes>}
    </Card>
  );
}

const DOORS: DoorTo[] = [
  { href: '/teacher/classes', picture: 'people', text: 'Your classes and their diary' },
  { href: '/teacher/students', picture: 'chart', text: 'Progress and remarks' },
  { href: '/teacher/calendar', picture: 'calendar', text: 'Lessons, exams and events' },
  { href: '/teacher/tools', picture: 'bulb', text: 'Lesson plans, worksheets, papers' },
];
const OWN: DoorTo[] = [
  DOORS[3], { href: '/learning-paths', picture: 'learn', text: 'Books, videos and notes' },
  { href: '/edu-ott', picture: 'screen', text: 'Videos of the IIT courses' },
];

const WEEK = 7 * 24 * 3600_000;
function InSchool() {
  const reach = useReach(), { classes, pupils, failed, retry } = useClasses(), { work } = useHomework();
  const quiet = pupils?.filter((p) => isQuiet(p)) ?? [], number = (n: number | undefined) => (n === undefined ? '–' : n.toLocaleString('en-IN'));
  const fresh = work?.flatMap((w) => w.handed).filter((h) => Date.now() - new Date(h.submittedAt).getTime() < WEEK).length;
  const watch = reach('/teacher/students');
  if (failed) return <Card><Failed what="Your classes" onRetry={retry} /></Card>;
  if (classes && !classes.length) {
    return <NoClass />;
  }
  return <>
    <Stats items={[
      { value: number(classes?.length), title: 'Classes', note: 'You teach this year', picture: 'home' },
      { value: number(pupils?.length), title: 'Students', note: 'In your classes', picture: 'people' },
      { value: number(fresh), title: 'Homework handed in', note: 'Last 7 days', picture: 'notebook' },
      { value: pupils ? number(quiet.length) : '–', title: 'Quiet students', note: 'Not here for 7 days', picture: 'clock' },
    ]} />
    {watch && quiet.length > 0 && (
      <Card>
        <Head title="Needs your attention" />
        <Row
          href="/teacher/students?show=quiet" lead={<Thing name="people" tone="warn" />} title={`${plural(quiet.length, 'student')} did not sign in for 7 days`}
          note={`${quiet.slice(0, 3).map((p) => p.fullName).join(', ')}${quiet.length > 3 ? ` and ${quiet.length - 3} more` : ''}`} />
      </Card>
    )}
    {watch && <Homework />}
  </>;
}

export default function Today() {
  const alone = useUser().isIndividualAccount, reach = useReach(), old = newAddress(useSearch());
  if (old) return <Redirect to={old} replace />;
  return (
    <div className="home">
      <Hero steps={null}>
        {!alone ? <NextLesson /> : <>
          <div className="hero-task">
            <Thing name="bulb" /><div><h2>What do you teach next?</h2><p className="soft">Let the AI write the plan, the worksheet or the paper.</p></div>
          </div>
          <div className="hero-actions"><Link href="/teacher/tools" className={buttonClass()}>Open the AI tools</Link></div>
        </>}
      </Hero>
      <TrialDays />
      {!alone && <InSchool />}
      <Doors to={alone ? OWN : DOORS} />
      {!alone && reach('/teacher/my-week') && <WeeklyReport role="teacher" />}
    </div>
  );
}
