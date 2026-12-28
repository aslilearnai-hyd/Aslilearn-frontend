import { useMemo } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '../kit/basics';
import { EventCalendar } from '../kit/EventCalendar';
import { Failed, Loading } from '../kit/States';
import { useDay } from '../shared/address';
import { useLive } from '../shared/useLive';
import { useSchoolEvents } from '../shared/useSchoolEvents';
import { useNextTasks } from './data';
import { calendarEvents } from './rules';

/** Homework, exams, quizzes, live classes and school events in one month. */
export function StudyCalendar() {
  const { exams, results, work, quizzes, loading, failed, retry } = useNextTasks();
  const [day, setDay] = useDay();
  const school = useSchoolEvents(day), { live, failed: noLive, retry: again } = useLive();
  const events = useMemo(() => calendarEvents({ exams, results, open: work?.open ?? [], quizzes, live, school: school.events }), [exams, results, work, quizzes, live, school.events]);
  if (failed) return <Failed what="Your calendar" onRetry={retry} />;
  if (loading) return <Loading rows={6} label="Loading your calendar" />;
  return (
    <>
      {school.failed && <div className="calendar-miss" role="alert"><p>School events did not load. Homework and exams are here.</p><Button look="quiet" small icon={RefreshCw} onClick={school.retry}>Try again</Button></div>}
      {noLive && <div className="calendar-miss" role="alert"><p>Live classes did not load.</p><Button look="quiet" small icon={RefreshCw} onClick={again}>Try again</Button></div>}
      <EventCalendar big start={day} events={events} loading={school.loading} onDay={setDay} />
    </>
  );
}
