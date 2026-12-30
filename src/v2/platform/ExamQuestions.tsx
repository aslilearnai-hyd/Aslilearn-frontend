import { useState } from 'react';
import { format } from 'date-fns';
import { ArrowDown, ArrowUp, Copy, FileSpreadsheet, Pencil, Plus, ScanText, Trash2 } from 'lucide-react';
import { Link, useParams } from 'wouter';
import { useApi, useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, Chip, Head, IconButton, Meter } from '../kit/basics';
import { Segment } from '../kit/Field';
import { MathText } from '../kit/MathText';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { classWords, plural } from '../lib/text';
import { Facts } from '../shared/Facts';
import { kindOf } from '../shared/question';
import { Asked, Solved } from '../shared/QuestionView';
import { useSave } from '../data/save';
import { classesOf, type OfficeExam } from './exam-form-rules';
import { stateOf, STATES, subjectName, typeName } from '../shared/exam';
import { EXAMS, useForWhom } from './Exams';
import { FromFile } from '../shared/FromFile';
import { questionForm, sharedTexts, TEMPLATE, type OfficeQuestion } from './question-form-rules';
import type { Picture } from './QuestionFields';
import { QuestionWindow } from './QuestionWindow';
import { DuplicateExam } from './DuplicateExam';
import '../shared/office.css';

/** How the server marks a line that it kept with a stand-in answer. */
const SAVED = /saved as 0/i, STEP = 20, when = (d: string) => format(new Date(d), 'EEE, d MMM yyyy, h:mm aaa');

function One({ q, n, last, exam, onChange }: { q: OfficeQuestion; n: number; last: boolean; exam: string; onChange: () => void }) {
  const path = `${EXAMS}/${exam}/questions/${q._id}`, move = useSave<{ displayOrder: number }>('PUT', path, [`${EXAMS}/${exam}`]), gone = useSave<void>('DELETE', path, [EXAMS]), to = (place: number) => move.run({ displayOrder: place }, `It is question ${place} now`);
  return (
    <Card className="solved">
      <Head title={`Question ${n}`} note={[subjectName(q.subject), q.chapter !== 'General' && q.chapter, kindOf(q).name].filter(Boolean).join(', ')}>{q.needsReview && <Chip tone="bad">Check it</Chip>}<Chip>{plural(q.marks, 'mark')}{q.negativeMarks ? `, ${q.negativeMarks} cut` : ''}</Chip></Head>
      {q.needsReview && q.reviewNote && <p className="field-error">{q.reviewNote}</p>}
      <Asked q={q} /><Solved q={q} />
      {q.explanation?.trim() && <div className="why"><h3>Why</h3><p><MathText text={q.explanation} subject={q.subject} /></p></div>}
      <div className="q-end"><Button look="plain" small icon={Pencil} onClick={onChange}>Change</Button>
        <IconButton icon={ArrowUp} label={`Move question ${n} up`} disabled={n === 1 || move.busy} onClick={() => to(n - 1)} /><IconButton icon={ArrowDown} label={`Move question ${n} down`} disabled={last || move.busy} onClick={() => to(n + 1)} />
        <Sure trigger={<Button look="quiet" small icon={Trash2}>Delete</Button>} title={`Delete question ${n}?`} note="It is gone for good. The others move up." yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The question is deleted', done)} /></div>
    </Card>
  );
}

export default function ExamQuestions() {
  const { id } = useParams<{ id: string }>(), exam = useData<OfficeExam>(`${EXAMS}/${id}`), questions = useApi<{ data: OfficeQuestion[]; figurePool?: Picture[] }>(`${EXAMS}/${id}/questions`), whom = useForWhom(), [edit, setEdit] = useState<OfficeQuestion | 'new' | null>(null), [file, setFile] = useState(false), [which, setWhich] = useState<'all' | 'check'>('all'), [first, setFirst] = useState(STEP), [copy, setCopy] = useState(false);
  const clear = useSave<void>('DELETE', `${EXAMS}/${id}/questions`, [EXAMS]), e = exam.data, all = questions.data?.data;
  if (!e || !all) return <Sheet title={e?.title ?? 'Exam'} back={['/super-admin/exams', 'All exams']}><Card>{exam.isError || questions.isError ? (exam.error?.message === 'Exam not found' ? <Empty picture="paper" title="This exam is not here" text="It may have been deleted. Look for it in the list of exams." /> : <Failed what="The exam" onRetry={() => { void exam.refetch(); void questions.refetch(); }} />) : <Loading rows={6} label="Loading the exam" />}</Card></Sheet>;
  const subjects = e.subjects?.length ? e.subjects : [e.subject ?? 'maths'], marks = all.reduce((n, q) => n + q.marks, 0), numbered = all.map((q, i) => ({ q, n: i + 1 })), check = numbered.filter(({ q }) => q.needsReview), list = which === 'check' && check.length ? check : numbered, full = all.length >= e.totalQuestions, state = STATES[stateOf(e)];
  return (
    <Sheet back={['/super-admin/exams', 'All exams']} title={e.title} note={[typeName(e.examType), ...subjects.map(subjectName)].join(', ')} actions={<><Button look="plain" icon={Copy} onClick={() => setCopy(true)}>Duplicate this exam</Button><Link className={buttonClass('plain')} href={`/super-admin/exams/${id}/edit`}><Pencil aria-hidden="true" />Change the exam</Link><Button icon={Plus} disabled={full} onClick={() => setEdit('new')}>Add a question</Button></>}>
      <Card>
        <Head title="The plan"><Chip tone={state[1]}>{state[0]}</Chip></Head>
        <Facts items={[['For', whom(e)], ['Classes', classesOf(e).map(classWords).join(', ')], ['Opens', when(e.startDate)], ['Closes', when(e.endDate)], ['Time', plural(e.duration, 'minute')], ['Tries', String(e.maxAttempts ?? 1)]]} />
        <div className="seats">{([['Questions', all.length, e.totalQuestions], ['Marks', marks, e.totalMarks]] as const).map(([name, has, of]) => <div key={name} className="seat"><p><span>{name}</span><b>{has} of {of}</b></p><Meter label={name} value={of ? Math.min(100, (has / of) * 100) : 0} tone={has < of ? 'warn' : 'ok'} /></div>)}</div>
        <div className="q-end">{full ? <p className="soft">All planned questions are in. To add more, change the exam first.</p> : <><Button look="plain" icon={FileSpreadsheet} onClick={() => setFile(true)}>From an Excel file</Button><Link className={buttonClass('plain')} href={`/super-admin/exams/${id}/paper`}><ScanText aria-hidden="true" />From a printed paper</Link></>}
          {all.length > 0 && <Sure trigger={<Button look="quiet" icon={Trash2}>Delete all questions</Button>} title="Delete all questions?" note={`${plural(all.length, 'question')} of this exam are gone for good. The exam itself stays.`} yes="Delete all" busy={clear.busy} run={(done) => clear.run(undefined, 'All questions are deleted', done)} />}</div>
      </Card>
      {!all.length && <Card><Empty picture="paper" title="No questions yet" text="Write them one by one, or bring many at once from a file."><Button onClick={() => setEdit('new')}>Add a question</Button></Empty></Card>}
      {check.length > 0 && <Segment label="Which questions" options={[{ value: 'all', label: `All (${all.length})` }, { value: 'check', label: `To check (${check.length})` }]} value={which} onChange={setWhich} />}
      {list.slice(0, first).map(({ q, n }) => <One key={q._id} q={q} n={n} last={n === all.length} exam={id} onChange={() => setEdit(q)} />)}
      {list.length > first && <Button look="plain" onClick={() => setFirst(first + STEP)}>Show {Math.min(STEP, list.length - first)} more</Button>}
      {edit && <QuestionWindow exam={id} question={edit === 'new' ? undefined : edit} start={edit === 'new' ? questionForm(undefined, all[all.length - 1]?.subject ?? subjects[0]) : undefined} title={edit === 'new' ? `Question ${all.length + 1}` : `Question ${all.indexOf(edit) + 1}`} subjects={subjects} texts={sharedTexts(all)} pool={questions.data!.figurePool} marks={{ whole: e.totalMarks, used: marks }} close={() => setEdit(null)} />}
      {file && <FromFile<{ created: number; errors?: string[] }> title="Questions from a file" note="One line for each question." example={{ name: 'questions-example.csv', rows: TEMPLATE }} to={{ path: `${EXAMS}/${id}/questions/bulk-upload` }} check={{ label: 'Leave out questions that are there already', name: 'allowDuplicates', on: 'false', off: 'true' }} read={(a) => ({ said: `${plural(a.created, 'question')} added`, wrong: (a.errors ?? []).filter((x) => !SAVED.test(x)), look: (a.errors ?? []).filter((x) => SAVED.test(x)) })} refresh={EXAMS} close={() => setFile(false)} />}
      {copy && <DuplicateExam exam={e} questions={all.length} close={() => setCopy(false)} />}
    </Sheet>
  );
}
