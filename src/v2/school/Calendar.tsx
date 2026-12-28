import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useApi } from '../data/api';
import { useSave } from '../data/save';
import { Sheet } from '../frame/Frame';
import { useReach } from '../frame/reach';
import { Button, Card, IconButton } from '../kit/basics';
import { EventCalendar } from '../kit/EventCalendar';
import { Failed } from '../kit/States';
import { Sure } from '../kit/Sure';
import { useDay } from '../shared/address';
import { useLive } from '../shared/useLive';
import { eventsOf, isPast, type SchoolEvent } from './calendar-rules';
import { EVENTS, EventWindow } from './EventWindow';
import { useExams } from './exam-data';
import '../shared/office.css';

/** An event that is over stays as it was. */
function Buttons({ event: e, change }: { event: SchoolEvent; change: () => void }) {
  const gone = useSave<void>('DELETE', `${EVENTS}/${e._id}`, [EVENTS]);
  return <>
    {!isPast(e.date) && <>
      <IconButton icon={Pencil} label={`Change ${e.name}`} onClick={change} />
      <Sure trigger={<IconButton icon={Trash2} label={`Delete ${e.name}`} />} title={`Delete ${e.name}?`} yes="Delete" busy={gone.busy}
        note="It goes out of the calendar of your teachers and students." run={(done) => gone.run(undefined, 'The event is deleted', done)} /></>}
  </>;
}

/** Exams, live classes and the events of the school. */
export default function Calendar() {
  const [day, setDay] = useDay(), own = useApi<SchoolEvent[]>(EVENTS), exams = useExams(), live = useLive(), reach = useReach(),
    [open, setOpen] = useState<SchoolEvent | 'new'>();
  const events = useMemo(() => eventsOf({ own: own.data ?? [], exams: exams.data ?? [], live: live.live }).map((e) => {
    const event = own.data?.find((x) => x._id === e.id);
    return { ...e, path: e.path && reach(e.path) ? e.path : undefined, end: event && <Buttons event={event} change={() => setOpen(event)} /> };
  }), [own.data, exams.data, live.live]); // eslint-disable-line react-hooks/exhaustive-deps -- `reach` stays the same for one person
  return (
    <Sheet note="Exams, live classes and the events of your school." actions={<Button icon={Plus} onClick={() => setOpen('new')}>Add an event</Button>}>
      <Card>
        {own.isError && !own.data && <Failed what="The events" onRetry={() => void own.refetch()} />}
        {exams.isError && !exams.data && <Failed what="The exams" onRetry={() => void exams.refetch()} />}
        {live.failed && <Failed what="Live classes" onRetry={live.retry} />}
        <EventCalendar big start={day} events={events} loading={own.isPending || exams.isPending} onDay={setDay} />
      </Card>
      {open && <EventWindow event={open === 'new' ? undefined : open} day={day} close={() => setOpen(undefined)} />}
    </Sheet>
  );
}
