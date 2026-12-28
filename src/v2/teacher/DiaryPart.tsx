import { useEffect, useRef, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useData } from '../data/api';
import { useSave } from '../data/save';
import { Button, Card, Head } from '../kit/basics';
import { DateField } from '../kit/DateField';
import { TextArea, TextField } from '../kit/Field';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { dayKey } from '../lib/dates';
import { DiaryList, entryDay, type Entry } from '../shared/DiaryList';
import { useFilters } from './ClassPick';
import { DIARY } from './data';
import { longName, type ClassRow } from './rules';
import './teacher.css';
import '../shared/office.css';

/**
 * One text for each class and day. The server overwrites without a word, so the text that is there is loaded first.
 * What was typed and not saved goes along to another class or day: nothing is thrown away unasked. `edit` counts up when an old entry is to be changed.
 */
function Write({ classes, id, day, edit, onPick }: { classes: ClassRow[]; id: string; day: string; edit: number; onPick: (id: string, day: string) => void }) {
  const found = useData<Entry[]>(`${DIARY}?from=${day}&to=${day}`), old = found.data?.find((e) => e.classId?._id === id);
  const [typed, setTyped] = useState<{ title: string; text: string } | null>(null), [problem, setProblem] = useState(''),
    box = useRef<HTMLTextAreaElement>(null);
  const { title, text } = typed ?? { title: old?.title ?? '', text: old?.content ?? '' }, write = (more: Partial<{ title: string; text: string }>) => {
    setTyped({ title, text, ...more }); setProblem('');
  };
  const save = useSave<{ classId: string; date: string; title: string; content: string }>('POST', DIARY, [DIARY]), cls = classes.find((c) => c._id === id);
  const seen = useRef(edit), ready = Boolean(found.data);
  useEffect(() => { if (ready && seen.current !== edit) { seen.current = edit; box.current?.focus(); box.current?.scrollIntoView({ block: 'center' }); } },
    [edit, ready]);
  const send = () => {
    if (!text.trim()) { setProblem('Write what the class did.'); box.current?.focus(); return; }
    save.run({ classId: id, date: day, title: title.trim(), content: text.trim() }, old ? 'The entry is changed' : 'The entry is saved', () => setTyped(null));
  };
  return (
    <Card>
      <Head title="What did the class do?" note="Your students and the school office can read it." />
      <form className="diary-form" noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
        <div className="two-fields">
          {classes.length > 1 && (
            <Select label="Class" options={classes.map((c) => ({ value: c._id, label: longName(c) }))} value={id} onChange={(v) => onPick(v, day)} />
          )}
          <DateField label="Day" value={day} onChange={(d) => onPick(id, d)} max={new Date()} />
        </div>
        {!found.data ? (found.isError ? <Failed what="This day" onRetry={() => void found.refetch()} /> : <Loading label="Loading this day" />) : <>
          {old && (
            <div className="chosen" role="status">
              <p>You already wrote for {cls ? longName(cls) : 'this class'} on this day. Saving {typed ? 'puts the text below in its place'
                : 'changes that entry'}.</p>
              {typed && <Button look="plain" small onClick={() => setTyped(null)}>Show what I wrote then</Button>}
            </div>
          )}
          <TextField label="Topic" help="Not needed." value={title} maxLength={200} onChange={(e) => write({ title: e.target.value })} />
          <TextArea ref={box} label="Work of the day" rows={5} value={text} error={problem} onChange={(e) => write({ text: e.target.value })} />
          <div><Button type="submit" busy={save.busy}>{old ? 'Save the changes' : 'Save the entry'}</Button></div>
        </>}
      </form>
    </Card>
  );
}

function Written({ id, classes, onEdit }: { id?: string; classes: ClassRow[]; onEdit: (id: string, day: string) => void }) {
  const { data, isError, refetch } = useData<Entry[]>(`${DIARY}?limit=200`), gone = useSave<string>('DELETE', (e) => `${DIARY}/${e}`, [DIARY]);
  const rows = data?.filter((e) => !id || e.classId?._id === id) ?? [];
  return (
    <Card>
      <Head title="Written before" />
      {!data ? (isError ? <Failed what="Your diary" onRetry={() => void refetch()} /> : <Loading label="Loading your diary" />)
        : !rows.length ? <Empty picture="notebook" title="Nothing written yet" text="Each day you save stands here, the newest on top." />
        : <DiaryList rows={rows} end={(e) => (
            <div className="two">
              {classes.some((c) => c._id === e.classId?._id) && <Button look="quiet" small icon={Pencil}
                onClick={() => onEdit(e.classId!._id, dayKey(e.forDate))}>Change</Button>}
              <Sure
                trigger={<Button look="quiet" small icon={Trash2}>Delete</Button>} title="Delete this entry?" yes="Delete" busy={gone.busy}
                note={`${entryDay(e)}. Your students no longer see it.`} run={(done) => gone.run(e._id, 'The entry is deleted', done)}
              />
            </div>
          )} />}
    </Card>
  );
}

/** The diary of all own classes, or of `only` one. */
export function DiaryPart({ classes, only }: { classes: ClassRow[]; only?: boolean }) {
  const { cls, set } = useFilters(classes), [day, setDay] = useState(dayKey(new Date())), [edit, setEdit] = useState(0),
    { _id: id } = (!only && cls) || classes[0];
  const pick = (c: string, d: string) => { if (c !== id) set('class', c); setDay(d); };
  return <>
    <Write classes={classes} id={id} day={day} edit={edit} onPick={pick} />
    <Written id={only ? id : undefined} classes={classes} onEdit={(c, d) => { pick(c, d); setEdit(edit + 1); }} />
  </>;
}
