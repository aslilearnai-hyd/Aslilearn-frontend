import { useRef, useState, type FormEvent } from 'react';
import { flushSync } from 'react-dom';
import { Trash2 } from 'lucide-react';
import { keepPreviousData } from '@tanstack/react-query';
import { useLocation, useParams } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useData, useSend } from '../data/api';
import { Sheet } from '../frame/Frame';
import { toFirstMistake } from '../lib/first-mistake';
import { Button, Card, Head } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { DateField } from '../kit/DateField';
import { TextArea, TextField } from '../kit/Field';
import { Select } from '../kit/Select';
import { Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { useSave } from '../data/save';
import { useBoards } from './data';
import { examBody, examForm, examMistakes, offeredSubjects, subjectsAddress, type ExamForm as Form, type OfficeExam } from './exam-form-rules';
import type { SubjectGroup } from '../shared/board-subjects';
import { TYPES } from '../shared/exam';
import { EXAMS } from './Exams';
import { SchoolPicks } from './SchoolPicks';
import { digits } from './school-rules';
import '../shared/office.css';

function Fields({ exam }: { exam?: OfficeExam }) {
  const [f, setForm] = useState<Form>(() => examForm(exam)), [wrong, setWrong] = useState<Partial<Record<keyof Form, string>>>({}), [problem, setProblem] = useState(''), page = useRef<HTMLFormElement>(null), boards = useBoards(), [, go] = useLocation(), { toast } = useToast();
  const list = useData<SubjectGroup[]>(subjectsAddress(f), { placeholderData: keepPreviousData }), offer = offeredSubjects(list.data ?? [], f.subjects, exam ? examForm(exam).subjects : []), full = { ...f, subjects: offer.chosen };
  const save = useSend<object, { data: { _id: string } }>(exam ? 'PUT' : 'POST', exam ? `${EXAMS}/${exam._id}` : EXAMS, ['/api/super-admin/']), gone = useSave<void>('DELETE', `${EXAMS}/${exam?._id}`, ['/api/super-admin/']);
  const set = (part: Partial<Form>) => { setForm((old) => ({ ...old, ...part })); setWrong((w) => Object.fromEntries(Object.entries(w).filter(([k]) => !(k in part)))); };
  const text = (name: 'title' | 'description' | 'instructions' | 'fromTime' | 'toTime') => ({ value: f[name], error: wrong[name], onChange: (e: { target: { value: string } }) => set({ [name]: e.target.value }) });
  const number = (name: 'attempts' | 'duration' | 'questions' | 'marks') => ({ inputMode: 'numeric' as const, value: f[name], error: wrong[name], onChange: (e: { target: { value: string } }) => set({ [name]: digits(e.target.value, 4) }) });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!list.data || list.isPlaceholderData) { setProblem('The subjects are not loaded yet. Try again in a moment.'); return; }
    flushSync(() => { setWrong(examMistakes(full, { questions: exam?.questions?.length ?? 0, marks: (exam?.questions as { marks?: number }[] | undefined)?.reduce((n, q) => n + (q.marks ?? 0), 0) ?? 0 })); setProblem(''); });
    if (toFirstMistake(page.current)) return;
    save.mutate(examBody(full), { onSuccess: ({ data }) => { toast({ title: exam ? 'The exam is saved' : 'The exam is planned', description: exam ? undefined : 'Now add its questions.' }); go(`/super-admin/exams/${data._id}`); }, onError: (x) => setProblem(x.message) });
  }
  return (
    <form ref={page} className="long-form" onSubmit={submit} noValidate autoComplete="off">
      <Card><Head title="Exam" /><div className="form-grid by-two">
        <TextField label="Name" {...text('title')} /><Select label="Kind" options={TYPES} value={f.examType} onChange={(examType) => set({ examType })} />
        <TextField label="Questions" {...number('questions')} /><TextField label="Marks in all" {...number('marks')} /><TextField label="Minutes" {...number('duration')} /><TextField label="How many tries" {...number('attempts')} />
        <div className="whole"><TextArea label="About it" rows={2} placeholder="Not needed" {...text('description')} /></div><div className="whole"><TextArea label="Rules the students read first" rows={3} placeholder="Not needed" {...text('instructions')} /></div>
      </div></Card>
      <Card><Head title="For whom, and which subjects" /><div className="form-grid">
        <div className="whole"><Choices label="Which schools" options={[{ value: 'board', title: 'One board', note: 'All schools of the board you choose' }, { value: 'all', title: 'All boards', note: 'Every school' }, { value: 'schools', title: 'Chosen schools', note: 'Only the schools you tick' }]} value={[f.whom]} onChange={([whom]) => set({ whom, schools: [] })} /></div>
        <Select label="Board" options={(boards.data ?? []).filter((b) => b.code === f.board || b.isActive !== false).map((b) => ({ value: b.code, label: boards.nameOf(b.code) }))} value={f.board} onChange={(board) => set({ board })} />
        {f.whom === 'schools' && <SchoolPicks value={f.schools} error={wrong.schools} onChange={(schools) => set({ schools })} />}
        <div className="whole"><Choices many short label="Classes" error={wrong.classes} options={Array.from({ length: 12 }, (_, i) => ({ value: `${i + 1}`, title: `Class ${i + 1}` }))} value={f.classes} onChange={(classes) => set({ classes: classes.sort((a, b) => +a - +b) })} /></div>
        {list.data ? offer.groups.map((g, i) => (
          <div key={g.title} className="whole"><Choices many short label={offer.groups.length > 1 ? `Subjects: ${g.title}` : 'Subjects'} error={i ? undefined : wrong.subjects}
            options={g.subjects.map((s) => ({ value: s.value, title: s.name }))} value={offer.chosen} onChange={(subjects) => set({ subjects })} /></div>
        )) : <div className="whole">{list.isError ? <Failed what="The subjects" onRetry={() => void list.refetch()} /> : <Loading rows={2} label="Loading the subjects" />}</div>}
      </div></Card>
      <Card><Head title="When" /><div className="form-grid by-two">
        <DateField label="Opens on" value={f.fromDay} error={wrong.fromDay} onChange={(fromDay) => set({ fromDay, ...(!f.toDay && { toDay: fromDay }) })} /><TextField label="Opens at" type="time" {...text('fromTime')} />
        <DateField label="Closes on" value={f.toDay} error={wrong.toDay} onChange={(toDay) => set({ toDay })} /><TextField label="Closes at" type="time" {...text('toTime')} />
      </div></Card>
      <Card className="form-end">{problem && <p className="problem" role="alert" tabIndex={-1}>{problem}</p>}<Button type="submit" busy={save.isPending}>{exam ? 'Save' : 'Plan the exam'}</Button><Button look="plain" onClick={() => go(exam ? `/super-admin/exams/${exam._id}` : EXAMS.replace('/api', ''))}>Cancel</Button>
        {exam && <Sure trigger={<Button look="quiet" icon={Trash2}>Delete the exam</Button>} title={`Delete ${exam.title}?`} note="Students cannot open it any more. Results they have already stay." yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The exam is deleted', () => { done(); go('/super-admin/exams'); })} />}</Card>
    </form>
  );
}

export default function ExamForm() {
  const { id } = useParams<{ id?: string }>(), { data, isError, refetch } = useData<OfficeExam>(`${EXAMS}/${id}`, { enabled: Boolean(id), staleTime: 0 });
  if (!id) return <Sheet title="New exam" back={['/super-admin/exams', 'All exams']} note="Plan it here. The questions come next."><Fields /></Sheet>;
  return <Sheet title={data?.title ?? 'Exam'} back={[`/super-admin/exams/${id}`, 'Questions of this exam']}>{data ? <Fields exam={data} /> : <Card>{isError ? <Failed what="The exam" onRetry={() => void refetch()} /> : <Loading rows={8} label="Loading the exam" />}</Card>}</Sheet>;
}
