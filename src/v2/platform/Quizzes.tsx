import { useState } from 'react';
import { ListChecks, Plus, Sparkles } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox, Segment, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Bank } from './Bank';
import { plain } from './content-rules';
import { useSave } from '../data/save';
import { forWhom, kindName, LEVELS, quizClass, type OfficeQuiz } from './quiz-form-rules';
import { CLASSES, QUIZZES, QuizWindow, useSubjects } from './QuizWindow';
import { digits } from './school-rules';
import { typedWords } from '../lib/text';
import { useTyped } from '../shared/address';
import '../shared/office.css';

/** The server lets AI write the questions, and makes a new quiz of them at once. */
function AiWindow({ onMade, close }: { onMade: (id: string) => void; close: () => void }) {
  const [f, setForm] = useState({ cls: '8', subject: '', difficulty: 'medium', count: '10', trial: false }), [tried, setTried] = useState(false), set = (part: Partial<typeof f>) => setForm({ ...f, ...part }), subjects = useSubjects(f.cls), make = useSave<object, { data: { quiz: { _id: string } } }>('POST', `${QUIZZES}/generate-questions`, [QUIZZES]), many = +f.count >= 1 && +f.count <= 50;
  return (
    <Window open onOpenChange={close} title="A quiz written by AI" note="Each quiz costs a little. Read the questions before students do: they see the quiz at once." footer={<><Button look="plain" onClick={close}>Cancel</Button><Button icon={Sparkles} busy={make.busy} onClick={() => { setTried(true); if (f.subject && many) make.run({ classNumber: f.cls, numberOfQuestions: +f.count, difficulty: f.difficulty, subjectId: f.subject, trialOnly: f.trial, promptOnLogin: false }, 'The quiz is ready. Read it now.', ({ data }) => { close(); onMade(data.quiz._id); }); }}>Write the quiz</Button></>}>
      <div className="form-grid"><Select label="Class" options={CLASSES} value={f.cls} onChange={(cls) => set({ cls, subject: '' })} /><Select label="Subject" options={subjects.options} value={f.subject} error={tried && !f.subject ? 'Choose the subject.' : ''} onChange={(subject) => set({ subject })} />
        <Select label="How hard" options={LEVELS} value={f.difficulty} onChange={(difficulty) => set({ difficulty })} /><TextField label="Questions" inputMode="numeric" value={f.count} error={tried && !many ? 'From 1 to 50.' : ''} onChange={(e) => set({ count: digits(e.target.value, 2) })} />
        <label className="check whole"><input type="checkbox" checked={f.trial} onChange={(e) => set({ trial: e.target.checked })} />Only for trial members</label></div>
    </Window>
  );
}

function List({ data }: { data: OfficeQuiz[] }) {
  const [typed, setTyped] = useTyped(), [cls, setCls] = useState(''), words = typedWords(typed), list = data.filter((q) => (!cls || q.classNumber === cls) && words.every((w) => `${q.title} ${q.subject?.name ?? ''}`.toLowerCase().includes(w)));
  return <>
    {data.length > 0 && <div className="find-line"><SearchBox label="Name or subject" value={typed} onChange={setTyped} /><Select hideLabel label="Class" options={[{ value: '', label: 'All classes' }, ...[...new Set(data.map((q) => q.classNumber ?? 'all'))].sort((a, b) => (+a || 0) - (+b || 0)).map((value) => ({ value, label: quizClass(value) }))]} value={cls} onChange={setCls} /></div>}
    <DataTable<OfficeQuiz> label="Quizzes" rows={list} rowKey={(q) => q._id} empty={<Empty picture="bulb" title={data.length ? 'No quiz fits' : 'No quizzes yet'} text={data.length ? 'Try other words or another class.' : 'Make the first one, then add its questions.'} />} columns={[
      { key: 'title', head: 'Quiz', sort: (q) => q.title, cell: (q) => <span className="person"><span><b>{q.title}</b><small>{[kindName(q), q.subject && plain(q.subject.name)].filter(Boolean).join(', ')}</small></span></span> }, { key: 'cls', head: 'Class', sort: (q) => +(q.classNumber ?? 0) || 0, cell: (q) => quizClass(q.classNumber) },
      { key: 'whom', head: 'For', sort: forWhom, cell: forWhom }, { key: 'count', head: 'Questions', sort: (q) => q.questions, cell: (q) => q.questions || <Chip tone="warn">None</Chip> }, { key: 'state', head: 'State', sort: (q) => String(q.isActive), cell: (q) => <Chip tone={q.isActive ? 'ok' : 'warn'}>{q.isActive ? 'On' : 'Switched off'}</Chip> },
      { key: 'do', head: '', cell: (q) => <Link className={buttonClass('plain', true)} href={`/super-admin/quizzes/${q._id}`} aria-label={`Open ${q.title}`}><ListChecks aria-hidden="true" />Open</Link> }]} /></>;
}

export default function Quizzes() {
  const bank = new URLSearchParams(useSearch()).get('show') === 'bank', [, go] = useLocation(), { data, isError, refetch } = useData<OfficeQuiz[]>(QUIZZES), [open, setOpen] = useState<'new' | 'ai' | null>(null), made = (id: string) => go(`/super-admin/quizzes/${id}`);
  return (
    <Sheet note="Short quizzes for students, and the questions of the daily quiz." actions={<><Button look="plain" icon={Sparkles} onClick={() => setOpen('ai')}>Written by AI</Button><Button icon={Plus} onClick={() => setOpen('new')}>New quiz</Button></>}>
      <Segment label="What to show" options={[{ value: 'quizzes', label: 'Quizzes' }, { value: 'bank', label: 'Daily questions' }]} value={bank ? 'bank' : 'quizzes'} onChange={(v) => go(`/super-admin/quizzes${v === 'bank' ? '?show=bank' : ''}`, { replace: true })} />
      {bank ? <Bank /> : <Card>{data ? <List data={data} /> : isError ? <Failed what="The quizzes" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the quizzes" />}</Card>}
      {open === 'new' && <QuizWindow onMade={made} close={() => setOpen(null)} />}{open === 'ai' && <AiWindow onMade={made} close={() => setOpen(null)} />}
    </Sheet>
  );
}
