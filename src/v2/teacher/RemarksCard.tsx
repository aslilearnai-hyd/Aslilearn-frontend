import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useData } from '../data/api';
import { useSave } from '../data/save';
import { useUser } from '../data/session';
import { Avatar, Button, Card, Chip, Head, Row } from '../kit/basics';
import { Segment, TextArea } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { dayWords } from '../lib/dates';
import { REMARKS, useMe } from './data';
import type { Remark } from './progress-rules';
import type { Pupil } from './rules';

const KIND = [{ value: 'good', label: 'Well done' }, { value: 'improve', label: 'To improve' }] as const;
const remarksOf = (id: string) => `/api/teacher/students/${id}/remarks`, reload = (id: string) => [remarksOf(id), REMARKS];

/** `old`: this remark is changed. The server keeps the subject of a remark as it was. */
function Write({ pupil, old, close }: { pupil: Pupil; old?: Remark; close: () => void }) {
  const subjects = useMe().data?.subjects ?? [], [subject, setSubject] = useState(''), [text, setText] = useState(old?.remark ?? ''),
    [problem, setProblem] = useState('');
  const [kind, setKind] = useState<'good' | 'improve'>(old && !old.isPositive ? 'improve' : 'good'),
    body = { remark: text.trim(), isPositive: kind === 'good' };
  const add = useSave<typeof body & { subject?: string }>('POST', remarksOf(pupil._id), reload(pupil._id));
  const change = useSave<typeof body>('PUT', `/api/teacher/remarks/${old?._id}`, reload(pupil._id));
  const save = () => {
    if (!body.remark) setProblem('Write the remark.');
    else if (old) change.run(body, 'The remark is changed', close);
    else add.run({ ...body, ...(subject && { subject }) }, 'The remark is saved', close);
  };
  return (
    <Window
      open onOpenChange={close} title={old ? 'Change the remark' : `Remark for ${pupil.fullName}`}
      note="The student and the other teachers of your school can read it."
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={add.busy || change.busy} onClick={save}>Save</Button></>}
    >
      <div className="long-form">
        <Segment label="Kind of remark" showLabel options={[...KIND]} value={kind} onChange={setKind} />
        {!old && subjects.length > 0 && (
          <Select label="Subject" value={subject} onChange={setSubject}
            options={[{ value: '', label: 'In general' }, ...subjects.map((s) => ({ value: s._id, label: s.name }))]} />
        )}
        <TextArea label="Remark" rows={4} value={text} error={problem} onChange={(e) => { setText(e.target.value); setProblem(''); }} />
      </div>
    </Window>
  );
}

export function RemarksCard({ pupil }: { pupil: Pupil }) {
  const { data, isError, refetch } = useData<Remark[]>(remarksOf(pupil._id)), me = useUser()._id, [open, setOpen] = useState<Remark | 'new' | null>(null);
  const gone = useSave<string>('DELETE', (id) => `/api/teacher/remarks/${id}`, reload(pupil._id));
  return (
    <Card>
      <Head title="Remarks" note="Written by the teachers of your school."><Button look="plain" onClick={() => setOpen('new')}>Write a remark</Button></Head>
      {!data ? (isError ? <Failed what="The remarks" onRetry={() => void refetch()} /> : <Loading label="Loading the remarks" />)
        : !data.length ? <Empty picture="chat" title="No remarks yet" text="Tell the student what goes well, or what to work on." />
        : <ul>{data.map((r) => (
            <Row
              key={r._id} lead={<Avatar name={r.teacherId?.fullName ?? 'Teacher'} />} title={r.remark}
              note={[r.teacherId?._id === me ? 'You' : r.teacherId?.fullName ?? 'Teacher', r.subject?.name, dayWords(r.createdAt)].filter(Boolean).join(', ')}
            >
              <Chip tone={r.isPositive ? 'ok' : 'warn'}>{r.isPositive ? 'Well done' : 'To improve'}</Chip>
              {r.teacherId?._id === me && <span className="two">
                <Button look="quiet" small icon={Pencil} onClick={() => setOpen(r)}>Change</Button>
                <Sure
                  trigger={<Button look="quiet" small icon={Trash2}>Delete</Button>} title="Delete this remark?" note={r.remark} yes="Delete" busy={gone.busy}
                  run={(done) => gone.run(r._id, 'The remark is deleted', done)}
                />
              </span>}
            </Row>
          ))}</ul>}
      {open && <Write pupil={pupil} old={open === 'new' ? undefined : open} close={() => setOpen(null)} />}
    </Card>
  );
}
