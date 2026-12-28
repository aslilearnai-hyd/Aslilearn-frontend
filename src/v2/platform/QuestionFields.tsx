import { useRef, useState } from 'react';
import { uploadFile } from '../data/upload';
import { Button } from '../kit/basics';
import { TextArea, TextField } from '../kit/Field';
import { Select } from '../kit/Select';
import { Upload } from '../kit/Upload';
import { pictureUrl } from '../shared/files';
import { KINDS } from '../shared/question';
import { OptionsEdit } from '../shared/OptionsEdit';
import { Asked, Choose } from '../shared/QuestionView';
import { subjectLabel } from '../shared/exam';
import { asQuestion, LEVELS, REASONING, type QuestionForm, type QuestionMistakes } from './question-form-rules';
import '../shared/office.css';

export type Picture = { url: string; name: string; order?: number; key?: string };
const NEW = 'new';

/** The picture of a question: one of the paper that was read, or a file. */
function QuestionPicture({ value, pool, error, onChange }: { value: string; pool: Picture[]; error?: string; onChange: (url: string) => void }) {
  const [wrong, setWrong] = useState(''), [busy, setBusy] = useState(false);
  const send = (file: File) => { setBusy(true); setWrong(''); void uploadFile(file, () => {}, new AbortController().signal, { path: '/api/super-admin/upload-question-image', field: 'image' }).then(onChange, (e: Error) => setWrong(e.message)).finally(() => setBusy(false)); };
  return (
    <div className="whole part">
      {pool.length > 0 && <div><p><b>Pictures of the paper</b></p><div className="pool">{pool.map((p) => <button key={p.url} type="button" aria-pressed={value === p.url} aria-label={p.name} onClick={() => onChange(value === p.url ? '' : p.url)}><img src={pictureUrl(p.url)} alt="" loading="lazy" /></button>)}</div></div>}
      <Upload label={busy ? 'Sending the picture' : value ? 'Another picture' : 'Picture'} locked={busy} accept={['.jpg', '.jpeg', '.png', '.webp', '.gif']} words="JPG, PNG or WebP" maxMb={5} items={[]} error={wrong || error} onAdd={([f]) => send(f)} onRemove={() => {}} onError={setWrong} />
      {value && <Button look="quiet" small onClick={() => onChange('')}>Take the picture away</Button>}
    </div>
  );
}

/** Everything that makes a question, of any kind, and below it how the students will see it. */
export function QuestionFields({ form: f, onChange, wrong, subjects, texts = [], pool = [] }: {
  form: QuestionForm; onChange: (form: QuestionForm) => void; wrong: QuestionMistakes; subjects: string[]; texts?: { id: string; text: string }[]; pool?: Picture[];
}) {
  const [made] = useState(() => `CASE-${Date.now().toString(36)}`), set = (part: Partial<QuestionForm>) => onChange({ ...f, ...part }), many = f.kind === 'multiple', first = useRef(f.kind);
  const text = (name: 'text' | 'assertion' | 'reason' | 'one' | 'two' | 'why' | 'shared' | 'chapter' | 'section' | 'number' | 'marks' | 'minus') => ({ value: f[name], error: wrong[name], onChange: (e: { target: { value: string } }) => set({ [name]: e.target.value }) });
  const kind = (k: string) => set({
    kind: k as QuestionForm['kind'],
    options: k === 'assertion_reason' && !f.options.some((o) => o.text.trim()) ? REASONING.map((t) => ({ text: t, right: false })) : k !== 'multiple' && f.options.filter((o) => o.right).length > 1 ? f.options.map((o) => ({ ...o, right: false })) : f.options,
    ...(f.sharedKind && f.sharedKind !== 'case' && k !== first.current && { shared: '', sharedId: '', sharedKind: '' }), // the reading help of the old kind
  });
  return (
    <div className="form-grid">
      <Select label="Kind of question" options={Object.entries(KINDS).filter(([k]) => k !== 'text').map(([value, { name }]) => ({ value, label: name }))} value={f.kind} onChange={kind} />
      <Select label="Subject" options={subjects.map((value) => ({ value, label: subjectLabel(value) }))} value={f.subject} error={wrong.subject} onChange={(subject) => set({ subject })} />
      {texts.length > 0 && <div className="whole"><Select label="Text before the question" options={[{ value: '', label: 'None' }, { value: NEW, label: 'A new text' }, ...texts.map((t) => ({ value: t.id, label: t.text.slice(0, 70) }))]} value={f.sharedKind === 'case' ? (texts.some((t) => t.id === f.sharedId) ? f.sharedId : NEW) : ''} onChange={(v) => set(v === '' ? { shared: '', sharedId: '', sharedKind: '' } : v === NEW ? { shared: '', sharedId: made, sharedKind: 'case' } : { shared: texts.find((t) => t.id === v)!.text, sharedId: v, sharedKind: 'case' })} /></div>}
      {(!texts.length || f.sharedKind !== '') && <div className="whole"><TextArea label={f.sharedKind && f.sharedKind !== 'case' ? 'How to answer' : 'Text to read first'} help={texts.some((t) => t.id === f.sharedId) ? 'Other questions use this text too. A change counts for all of them.' : undefined} rows={2} placeholder="Not needed" value={f.shared} onChange={(e) => set({ shared: e.target.value, ...(!f.sharedKind && { sharedId: made, sharedKind: 'case' }) })} /></div>}
      <div className="whole"><TextArea label="Question" rows={3} placeholder={f.kind === 'assertion_reason' ? 'Not needed here' : undefined} {...text('text')} /></div>
      {f.kind === 'assertion_reason' && <><div className="whole"><TextArea label="Assertion" rows={2} {...text('assertion')} /></div><div className="whole"><TextArea label="Reason" rows={2} {...text('reason')} /></div></>}
      {f.kind === 'match_following' && <><TextArea label="First column" help="One line for each, for example A. Force" rows={4} {...text('one')} /><TextArea label="Second column" help="One line for each, for example 1. Newton" rows={4} {...text('two')} /></>}
      <QuestionPicture value={f.image} pool={pool} onChange={(image) => set({ image })} />
      {f.kind === 'integer' ? <TextField label="Right answer" inputMode="numeric" help="A whole number." {...text('number')} /> : (
        <OptionsEdit options={f.options} many={many} error={wrong.options} onChange={(options) => set({ options })} />
      )}
      <TextField label="Marks" inputMode="decimal" {...text('marks')} /><TextField label="Marks cut for a wrong answer" inputMode="decimal" {...text('minus')} />
      <div className="whole"><TextArea label="Why it is right" help="Students read it after the exam." rows={2} placeholder="Not needed" {...text('why')} /></div>
      <TextField label="Chapter" placeholder="Not needed" {...text('chapter')} /><Select label="How hard" options={LEVELS} value={f.difficulty} onChange={(difficulty) => set({ difficulty })} />
      <TextField label="Part of the paper" help="Empty: the name of the subject." {...text('section')} />
      {(f.text || f.image || f.assertion) && <div className="whole look"><h3>So the students see it</h3><Asked q={asQuestion(f)} /><Choose q={asQuestion({ ...f, options: f.options.filter((o) => o.text.trim()) })} answer={undefined} onAnswer={() => {}} locked /></div>}
    </div>
  );
}
