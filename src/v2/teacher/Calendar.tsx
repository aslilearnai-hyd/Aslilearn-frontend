import { useMemo } from 'react';
import { Sheet } from '../frame/Frame';
import { Card } from '../kit/basics';
import { EventCalendar } from '../kit/EventCalendar';
import { Failed } from '../kit/States';
import { useSchoolEvents } from '../shared/useSchoolEvents';
import { useLive } from '../shared/useLive';
import { useDay } from '../shared/address';
import { useReach } from '../frame/reach';
import { eventsOf, type FromServer } from './calendar-rules';
import { useClasses, useHomework } from './data';
import { useExams } from './exam-data';

/** Exams, events of the school, live classes and the last days of the own homework. */
export default function Calendar() {
  const [day, setDay] = useDay(), school = useSchoolEvents<FromServer>(day), live = useLive(), homework = useHomework();
  const { classes } = useClasses(), own = useExams(undefined, Boolean(classes?.length)), reach = useReach();
  const events = useMemo(() => eventsOf({ school: school.events, live: live.live, work: homework.work ?? [], own: own.data?.exams ?? [] })
    .map((e) => (e.path && !reach(e.path) ? { ...e, path: undefined } : e)),
  // `reach` stays the same for one person
  [school.events, live.live, homework.work, own.data]);
  return (
    <Sheet note="Exams, homework, live classes and events of the school.">
      <Card>
        {school.failed && <Failed what="Exams and school events" onRetry={school.retry} />}
        {homework.failed && <Failed what="Homework" onRetry={homework.retry} />}
        {live.failed && <Failed what="Live classes" onRetry={live.retry} />}
        {own.isError && !own.data && <Failed what="Your exams" onRetry={() => void own.refetch()} />}
        <EventCalendar big start={day} events={events} loading={school.loading || (!homework.work && !homework.failed)} onDay={setDay} />
      </Card>
    </Sheet>
  );
}
