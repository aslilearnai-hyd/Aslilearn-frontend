import { useState } from 'react';
import { useSave } from '../data/save';
import { Button } from '../kit/basics';
import { DateField } from '../kit/DateField';
import { TextArea, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { useTry } from '../kit/useTry';
import { dayKey } from '../lib/dates';
import { bodyOf, mistakes, type EventForm, type SchoolEvent } from './calendar-rules';
import '../shared/office.css';

export const EVENTS = '/api/admin/events';

/** A new event, or an old one to change. No photo: the server keeps one but shows it to nobody (OPEN_PROBLEMS, section G). */
export function EventWindow({ event, day, close }: { event?: SchoolEvent; day: Date; close: () => void }) {
  const today = dayKey(new Date()), was = event && dayKey(event.date), save = useSave<EventForm>(event ? 'PUT' : 'POST',
    event ? `${EVENTS}/${event._id}` : EVENTS, [EVENTS]);
  const [f, setForm] = useState<EventForm>({ name: event?.name ?? '', date: was ?? (dayKey(day) < today ? today : dayKey(day)),
    description: event?.description ?? '' });
  const { show, go } = useTry(), wrong = mistakes(f), set = (part: Partial<EventForm>) => setForm({ ...f, ...part });
  return (
    <Window open onOpenChange={close} title={event ? 'Change the event' : 'New event'} note="Your teachers and students see it in their calendar."
      onSend={() => go(() => save.run(bodyOf(f), event ? 'The event is changed' : 'The event is in the calendar', close))}
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button type="submit" busy={save.busy}>{event ? 'Save' : 'Add the event'}</Button></>}>
      <div className="form-grid">
        <div className="whole"><TextField label="Name of the event" value={f.name} error={show(wrong.name)}
          onChange={(e) => set({ name: e.target.value })} /></div>
        <DateField label="Day" min={new Date()} value={f.date} error={show(wrong.date)} onChange={(date) => set({ date })} />
        <div className="whole"><TextArea label="More about it" rows={3} value={f.description} onChange={(e) => set({ description: e.target.value })} /></div>
      </div>
    </Window>
  );
}
