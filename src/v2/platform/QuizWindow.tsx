import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useData } from '../data/api';
import { Button } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { SearchBox, Segment, TextArea, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Sure } from '../kit/Sure';
import { classOf, plain, type SubjectRow } from './content-rules';
import { useSave } from '../data/save';
import { HOLDS_EXAMS, useBoards } from './data';
import { AUDIENCES, DAYS, KINDS, LEVELS, quizBody, quizForm, quizMistakes, type OfficeQuiz, type QuizForm } from './quiz-form-rules';
import { SchoolPicks } from './SchoolPicks';
import { digits } from './school-rules';
import type { Member } from './trial-rules';
import '../shared/office.css';

export const QUIZZES = '/api/super-admin/iq-rank-activities';
export const CLASSES = Array.from({ length: 12 }, (_, i) => ({ value: `${i + 1}`, label: `Class ${i + 1}` }));
/** The subjects of a class, with their board: a quiz belongs to one of them. */
export function useSubjects(cls: string) {
  const all = useData<SubjectRow[]>('/api/super-admin/subjects').data ?? [], boards = useBoards(), list = all.filter((s) => HOLDS_EXAMS.includes(s.board) && (cls === 'all' || classOf(s) === cls));
  return { all, options: list.map((s) => ({ value: s._id, label: plain(s.name), note: [boards.nameOf(s.board), s.productCategory, cls === 'all' && classOf(s) && `Class ${classOf(s)}`].filter(Boolean).join(', ') })).sort((a, b) => a.label.localeCompare(b.label)) };
}
function Members({ value, error, onChange }: { value: string[]; error?: string; onChange: (ids: string[]) => void }) {
  const all = useData<{ members: Member[] }>('/api/super-admin/trial-members').data?.members.filter((m) => m.role !== 'teacher') ?? [], [typed, setTyped] = useState(''), words = typed.toLowerCase().trim();
  return <div className="whole schools-pick"><SearchBox label="Find a member" value={typed} onChange={setTyped} /><Choices many label="Members" help={`${value.length} chosen`} error={error} options={all.filter((m) => value.includes(m.id) || `${m.fullName} ${m.email}`.toLowerCase().includes(words)).slice(0, 30).map((m) => ({ value: m.id, title: m.fullName, note: m.email }))} value={value} onChange={onChange} /></div>;
}

export function QuizWindow({ quiz, onMade, onGone, close }: { quiz?: OfficeQuiz; onMade?: (id: string) => void; onGone?: () => void; close: () => void }) {
  const [f, setForm] = useState<QuizForm>(() => quizForm(quiz)), [tried, setTried] = useState(false), wrong = tried ? quizMistakes(f) : {}, set = (part: Partial<QuizForm>) => setForm({ ...f, ...part }), subjects = useSubjects(f.cls);
  const save = useSave<object, { data: OfficeQuiz }>(quiz ? 'PUT' : 'POST', quiz ? `${QUIZZES}/${quiz._id}` : QUIZZES, [QUIZZES]), gone = useSave<void>('DELETE', `${QUIZZES}/${quiz?._id}`, [QUIZZES]);
  const own = quiz?.subject && !subjects.options.some((o) => o.value === quiz.subject!._id) ? [{ value: quiz.subject._id, label: plain(quiz.subject.name) }] : [];
  const send = () => { setTried(true); if (!Object.keys(quizMistakes(f)).length) save.run(quizBody(f, subjects.all.find((s) => s._id === f.subject)?.board), quiz ? 'The quiz is saved' : 'The quiz is made. Now add its questions.', ({ data }) => { close(); onMade?.(data._id); }); };
  return (
    <Window open side onOpenChange={close} title={quiz ? quiz.title : 'New quiz'} footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={send}>{quiz ? 'Save' : 'Make the quiz'}</Button></>}>
      <div className="form-grid">
        <div className="whole"><TextField label="Name" value={f.title} error={wrong.title} onChange={(e) => set({ title: e.target.value })} /></div>
        <Select label="Class" options={[{ value: 'all', label: 'All classes' }, ...CLASSES]} value={f.cls} onChange={(cls) => set({ cls, subject: '' })} /><Select label="Subject" options={[...own, ...subjects.options]} value={f.subject} error={wrong.subject} onChange={(subject) => set({ subject })} />
        <Select label="How hard" options={LEVELS} value={f.difficulty} onChange={(difficulty) => set({ difficulty })} />{f.schedule === 'once' && <Select label="Kind" options={KINDS} value={f.type} onChange={(type) => set({ type })} />}
        <TextField label="Minutes" inputMode="numeric" value={f.duration} error={wrong.duration} onChange={(e) => set({ duration: digits(e.target.value, 3) })} /><TextField label="Points" inputMode="numeric" value={f.points} error={wrong.points} onChange={(e) => set({ points: digits(e.target.value, 5) })} />
        <div className="whole"><Segment showLabel label="How often" options={[{ value: 'once', label: 'Once' }, { value: 'daily', label: 'Every day' }, { value: 'weekly', label: 'Every week' }]} value={f.schedule} onChange={(schedule) => set({ schedule })} /></div>
        {f.schedule === 'weekly' && <div className="whole"><Choices many short label="On which days" error={wrong.days} options={DAYS} value={f.days} onChange={(days) => set({ days })} /></div>}
        <div className="whole"><Choices label="For whom" options={AUDIENCES} value={[f.audience]} onChange={([audience]) => set({ audience })} /></div>
        {f.audience === 'schools' && <SchoolPicks value={f.schools} error={wrong.schools} onChange={(schools) => set({ schools })} />}{f.audience === 'specific_members' && <Members value={f.members} error={wrong.members} onChange={(members) => set({ members })} />}
        {f.audience === 'trial' && <label className="check whole"><input type="checkbox" checked={f.prompt} onChange={(e) => set({ prompt: e.target.checked })} />Show it right after they sign in</label>}
        <div className="whole"><TextArea label="About it" rows={2} placeholder="Not needed" value={f.description} onChange={(e) => set({ description: e.target.value })} /></div>
        <label className="check whole"><input type="checkbox" checked={f.active} onChange={(e) => set({ active: e.target.checked })} />Students can see it</label>
        {quiz && <div className="card-actions"><Sure trigger={<Button look="quiet" icon={Trash2}>Delete</Button>} title={`Delete ${quiz.title}?`} note="The quiz and what students scored in it are gone for good." yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The quiz is deleted', () => { done(); close(); onGone?.(); })} /></div>}
      </div>
    </Window>
  );
}
