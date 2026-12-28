import { useState } from 'react';
import { format } from 'date-fns';

import { CircleStop, Pencil, Plus, Radio, Trash2 } from 'lucide-react';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { DateField } from '../kit/DateField';
import { SearchBox, Segment, TextArea, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import type { Tone } from '../lib/dates';
import { plural, typedWords } from '../lib/text';
import { useSave } from '../data/save';
import { whenBody, whenOf } from './live-rules';
import { SchoolPicks } from './SchoolPicks';
import '../shared/office.css';

type Office = { _id: string; schoolName?: string; fullName?: string };
type Live = { _id: string; title: string; description?: string; youtubeUrl?: string; visibility?: 'teacher' | 'student' | 'both'; status: 'scheduled' | 'live' | 'ended' | 'cancelled'; scheduledStartTime?: string; adminId?: Office | null; schoolAdminIds?: Office[]; streamerTeacher?: { fullName?: string } | null };
const LIST = '/api/super-admin/streams', PATH = '/api/super-admin/live-sessions', SEES = { teacher: 'Teachers', student: 'Students', both: 'Teachers and students' } as const, STATE: Record<Live['status'], [string, Tone]> = { live: ['Live now', 'warn'], scheduled: ['Planned', 'info'], ended: ['Over', 'ok'], cancelled: ['Cancelled', 'bad'] };
const schoolsOf = (l: Live) => (l.schoolAdminIds?.length ? l.schoolAdminIds : l.adminId ? [l.adminId] : []);
const isYoutube = (t: string) => { try { return /(^|\.)(youtube(-nocookie)?\.com|youtu\.be)$/.test(new URL(t.trim()).hostname); } catch { return false; } };

function LiveWindow({ live, close }: { live?: Live; close: () => void }) {
  const [before] = useState(() => whenOf(live)), [at, setAt] = useState(before), { when, day, time } = at, [tried, setTried] = useState(false);
  const [f, setForm] = useState({ title: live?.title ?? '', youtubeUrl: live?.youtubeUrl ?? '', schoolAdminIds: live ? schoolsOf(live).map((s) => s._id) : [], visibility: live?.visibility ?? 'both' as const, description: live?.description ?? '' });
  const save = useSave<object>(live ? 'PUT' : 'POST', live ? `${PATH}/${live._id}` : PATH, [LIST]), gone = useSave<void>('DELETE', `/api/streams/${live?._id}`, [LIST]), set = (part: Partial<typeof f>) => setForm({ ...f, ...part });
  const wrong = { title: f.title.trim() ? '' : 'Write the name.', link: isYoutube(f.youtubeUrl) ? '' : 'Copy the address of the live video from YouTube.', schools: f.schoolAdminIds.length ? '' : 'Choose at least one school.', day: when === 'later' && !day ? 'Choose the day.' : '', time: when === 'later' && !time ? 'Write the time.' : '' }, see = (t: string) => (tried ? t : '');
  return (
    <Window open side onOpenChange={close} title={live ? live.title : 'New live lesson'} note="It plays inside the app, under EduOTT." footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={() => { setTried(true); if (!Object.values(wrong).some(Boolean)) save.run({ ...f, title: f.title.trim(), youtubeUrl: f.youtubeUrl.trim(), description: f.description.trim(), ...whenBody(at, live && before) }, live ? 'Saved' : 'The lesson is there for the schools', close); }}>{live ? 'Save' : 'Add the lesson'}</Button></>}>
      <div className="form-grid">
        <div className="whole"><TextField label="Name" value={f.title} error={see(wrong.title)} onChange={(e) => set({ title: e.target.value })} /></div>
        <div className="whole"><TextField label="YouTube address" type="url" placeholder="https://www.youtube.com/live/…" value={f.youtubeUrl} error={see(wrong.link)} onChange={(e) => set({ youtubeUrl: e.target.value })} /></div>
        <Segment showLabel label="When" options={[...(before.when === 'over' ? [{ value: 'over' as const, label: STATE[live!.status][0] }] : []), { value: 'now' as const, label: 'Now' }, { value: 'later' as const, label: 'Later' }]} value={when} onChange={(w) => setAt({ ...at, when: w })} /><Segment showLabel label="Who sees it" options={[{ value: 'both', label: 'Both' }, { value: 'student', label: 'Students' }, { value: 'teacher', label: 'Teachers' }]} value={f.visibility} onChange={(visibility) => set({ visibility })} />
        {when === 'later' && <><DateField label="Day" min={new Date()} value={day} error={see(wrong.day)} onChange={(d) => setAt({ ...at, day: d })} /><TextField label="Time" type="time" value={time} error={see(wrong.time)} onChange={(e) => setAt({ ...at, time: e.target.value })} /></>}
        <SchoolPicks value={f.schoolAdminIds} error={see(wrong.schools)} onChange={(schoolAdminIds) => set({ schoolAdminIds })} />
        <div className="whole"><TextArea label="About it" rows={2} placeholder="Not needed" value={f.description} onChange={(e) => set({ description: e.target.value })} /></div>
        {live && <div className="card-actions">{live.status === 'live' && <Button look="plain" icon={CircleStop} busy={save.busy} onClick={() => save.run({ status: 'ended' }, 'The lesson is over', close)}>It is over</Button>}<Sure trigger={<Button look="quiet" icon={Trash2}>Delete</Button>} title={`Delete ${live.title}?`} note="Nobody can open it any more." yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The lesson is deleted', () => { done(); close(); })} /></div>}
      </div>
    </Window>
  );
}

export default function LiveLessons() {
  const { data, isError, refetch } = useData<Live[]>(LIST), [typed, setTyped] = useState(''), [edit, setEdit] = useState<Live | 'new' | null>(null), names = (l: Live) => schoolsOf(l).map((s) => s.schoolName || s.fullName || 'School'), words = typedWords(typed);
  const list = (data ?? []).map((l) => (l.status ? l : { ...l, status: 'scheduled' as const })).filter((l) => words.every((w) => `${l.title} ${names(l).join(' ')}`.toLowerCase().includes(w)));
  return (
    <Sheet note="Live lessons from YouTube for the schools you choose." actions={<Button icon={Plus} onClick={() => setEdit('new')}>New live lesson</Button>}>
      <Card>{!data ? (isError ? <Failed what="The live lessons" onRetry={() => void refetch()} /> : <Loading rows={5} label="Loading the live lessons" />) : <>
        {data.length > 0 && <div className="find-line"><SearchBox label="Name or school" value={typed} onChange={setTyped} /></div>}
        <DataTable<Live> label="Live lessons" rows={list} rowKey={(l) => l._id} empty={<Empty picture="screen" title={typed ? 'No lesson fits' : 'No live lessons yet'} text={typed ? 'Try other words.' : 'Start a live video on YouTube, then add its address here.'} />} columns={[
          { key: 'title', head: 'Lesson', sort: (l) => l.title, cell: (l) => <span className="person"><span><b>{l.title}</b><small>{l.streamerTeacher?.fullName ?? l.description}</small></span></span> }, { key: 'state', head: 'State', sort: (l) => l.status, cell: (l) => <Chip tone={STATE[l.status][1]}>{STATE[l.status][0]}</Chip> },
          { key: 'when', head: 'When', sort: (l) => l.scheduledStartTime, cell: (l) => (l.scheduledStartTime ? format(new Date(l.scheduledStartTime), 'd MMM, h:mm aaa') : '–') }, { key: 'schools', head: 'Schools', sort: (l) => names(l).length, cell: (l) => (names(l).length > 2 ? plural(names(l).length, 'school') : names(l).join(', ') || '–') }, { key: 'sees', head: 'Who sees it', wideOnly: true, cell: (l) => SEES[l.visibility ?? 'both'] },
          { key: 'do', head: '', cell: (l) => <Button look="plain" small icon={l.status === 'live' ? Radio : Pencil} onClick={() => setEdit(l)}>Change</Button> }]} /></>}</Card>
      {edit && <LiveWindow live={edit === 'new' ? undefined : edit} close={() => setEdit(null)} />}
    </Sheet>
  );
}
