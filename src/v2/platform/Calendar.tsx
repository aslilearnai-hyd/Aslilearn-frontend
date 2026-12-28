import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Plus, Trash2 } from 'lucide-react';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, Card, IconButton } from '../kit/basics';
import { DateField } from '../kit/DateField';
import { EventCalendar } from '../kit/EventCalendar';
import { Segment, TextArea, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Failed } from '../kit/States';
import { Sure } from '../kit/Sure';
import { dayKey } from '../lib/dates';
import { eventBody, eventMistakes, shown, type Entry, type NewEvent } from './calendar-rules';
import { useSave } from '../data/save';
import { isActive, nameOf, useSchools } from './data';
import '../shared/office.css';

const PATH = '/api/super-admin/calendar/events';

function AddEvent({ day, school, schools, close }: { day: Date; school: string; schools: { value: string; label: string }[]; close: () => void }) {
  const today = dayKey(new Date()), [tried, setTried] = useState(false);
  const [f, setForm] = useState<NewEvent>({ title: '', schoolId: school, from: dayKey(day) < today ? today : dayKey(day), to: '', start: '', end: '', eventKind: 'custom', description: '' });
  const wrong = tried ? eventMistakes(f) : {}, set = (part: Partial<NewEvent>) => setForm({ ...f, ...part }), save = useSave<ReturnType<typeof eventBody>>('POST', PATH, [PATH]);
  return (
    <Window open onOpenChange={close} title="New event" note="Teachers and students of the school see it in their calendar." footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={() => { setTried(true); if (!Object.keys(eventMistakes(f)).length) save.run(eventBody(f), 'The event is in the calendar', close); }}>Add the event</Button></>}>
      <div className="form-grid">
        <div className="whole"><TextField label="Name of the event" value={f.title} error={wrong.title} onChange={(e) => set({ title: e.target.value })} /></div>
        <div className="whole"><Select label="School" options={schools} value={f.schoolId} error={wrong.schoolId} onChange={(schoolId) => set({ schoolId })} /></div>
        <DateField label="First day" min={new Date()} value={f.from} error={wrong.from} onChange={(from) => set({ from })} />
        <DateField label="Last day" optional help="Only when it takes more than one day." min={new Date()} value={f.to} error={wrong.to} onChange={(to) => set({ to })} />
        <TextField label="Starts at" type="time" value={f.start} onChange={(e) => set({ start: e.target.value })} />
        <TextField label="Ends at" type="time" value={f.end} error={wrong.end} onChange={(e) => set({ end: e.target.value })} />
        <div className="whole"><Segment showLabel label="Kind" options={[{ value: 'custom', label: 'Event' }, { value: 'holiday', label: 'Holiday' }]} value={f.eventKind} onChange={(eventKind) => set({ eventKind })} /></div>
        <div className="whole"><TextArea label="More about it" rows={3} value={f.description} onChange={(e) => set({ description: e.target.value })} /></div>
      </div>
    </Window>
  );
}

function Delete({ id, title }: { id: string; title: string }) {
  const gone = useSave<void>('DELETE', `${PATH}/${id}`, [PATH]);
  return <Sure trigger={<IconButton icon={Trash2} label={`Delete ${title}`} />} title={`Delete ${title}?`} note="It goes out of every calendar of the school." yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The event is deleted', done)} />;
}

export default function Calendar() {
  const [month, setMonth] = useState(() => new Date()), [day, setDay] = useState(() => new Date()), [school, setSchool] = useState('all'), [adding, setAdding] = useState(false);
  const { data, isError, isFetching, refetch } = useData<Entry[]>(`${PATH}?month=${format(month, 'yyyy-MM')}&schoolId=${school}`, { placeholderData: (old) => old }), schools = (useSchools().data ?? []).filter(isActive).map((s) => ({ value: s.id, label: nameOf(s) }));
  const events = useMemo(() => shown(data ?? []).map(({ mine, ...e }) => ({ ...e, end: mine ? <Delete id={e.id} title={e.title} /> : undefined })), [data]);
  return (
    <Sheet note="Exams, holidays and events of the schools." actions={<Button icon={Plus} onClick={() => setAdding(true)}>Add an event</Button>}>
      <Card>
        <div className="filter"><Select label="School" options={[{ value: 'all', label: 'All schools' }, ...schools]} value={school} onChange={setSchool} /></div>
        {isError && <Failed what="The events" onRetry={() => void refetch()} />}
        <EventCalendar big events={events} loading={isFetching} onMonth={setMonth} onDay={setDay} />
      </Card>
      {adding && <AddEvent day={day} school={school === 'all' ? '' : school} schools={schools} close={() => setAdding(false)} />}
    </Sheet>
  );
}
