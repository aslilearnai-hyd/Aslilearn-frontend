import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Pencil, Trash2 } from 'lucide-react';
import { useLocation, useParams, useSearch } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { normalizeExtractedPdfRows, withMissingPdfRows, type PdfQuestionRow } from '@/lib/exam-paper-rows';
import { api, useApi, useData } from '../data/api';
import { trouble } from '../data/trouble';
import { sendFile } from '../data/upload';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip, Head, Meter } from '../kit/basics';
import { Segment } from '../kit/Field';
import { Failed, Loading } from '../kit/States';
import { Upload } from '../kit/Upload';
import { plural } from '../lib/text';
import { kindOf } from '../shared/question';
import { Asked, Solved } from '../shared/QuestionView';
import { noRoom, type OfficeExam } from './exam-form-rules';
import { subjectName } from '../shared/exam';
import { EXAMS } from './Exams';
import { asQuestion, formOfRow, questionBody, questionMistakes, type OfficeQuestion, type QuestionForm } from './question-form-rules';
import type { Picture } from './QuestionFields';
import { QuestionWindow } from './QuestionWindow';
import '../shared/office.css';

type Job = { status: 'queued' | 'running' | 'completed'; progress?: string; message?: string; data?: PdfQuestionRow[]; meta?: { missingNumbers?: number[]; paperImages?: Partial<Picture>[]; answerKey?: { found?: boolean; applied?: boolean; reason?: string } } };
type Draft = { id: number; n: number; form: QuestionForm; note: string; failed?: string };
const STEP = 20;

/** What was read, as questions that can be corrected. Nothing is saved until the office says so. */
function Read({ exam, job, again }: { exam: OfficeExam; job: Job; again: () => void }) {
  const subjects = exam.subjects?.length ? exam.subjects : [exam.subject ?? 'maths'], pool = (job.meta?.paperImages ?? []).filter((p): p is Picture => Boolean(p.url)).map((p, i) => ({ ...p, name: p.name || `Picture ${i + 1}` }));
  const [drafts, setDrafts] = useState<Draft[]>(() => withMissingPdfRows(normalizeExtractedPdfRows(job.data ?? []), (job.meta?.missingNumbers ?? []).map(Number)).map((r, i) => ({ id: i, n: Number(r.questionNumber) > 0 ? Number(r.questionNumber) : i + 1, form: formOfRow(r, subjects), note: r.validationFlags?.includes('missing_from_pdf') ? 'The reader did not find this question. Write it, or take it away.' : r.solvable === false ? r.validationNote || 'Look at this one.' : '' })));
  const [edit, setEdit] = useState<Draft | null>(null), [which, setWhich] = useState<'all' | 'check'>('all'), [first, setFirst] = useState(STEP), [sent, setSent] = useState<number | null>(null), client = useQueryClient(), { toast } = useToast(), [, go] = useLocation(), key = job.meta?.answerKey;
  const looks = drafts.map((d) => ({ ...d, wrong: Object.values(questionMistakes(d.form))[0] ?? '' })), check = looks.filter((d) => d.wrong || d.note || d.failed), stuck = looks.filter((d) => d.wrong), list = which === 'check' && check.length ? check : looks, room = exam.totalQuestions - (exam.questions?.length ?? 0);
  useEffect(() => { const warn = (e: BeforeUnloadEvent) => { if (drafts.length) e.preventDefault(); }; addEventListener('beforeunload', warn); return () => removeEventListener('beforeunload', warn); }, [drafts.length]);

  async function save() {
    const left: Draft[] = [], path = `${EXAMS}/${exam._id}/questions`; setSent(0);
    let now: { data: OfficeQuestion[]; figurePool?: Picture[] };
    try { now = await api(path); } catch (e) { toast({ ...trouble(e), variant: 'destructive' }); setSent(null); return; }
    let used = now.data.reduce((n, q) => n + q.marks, 0);
    for (const [i, d] of drafts.entries()) { // one after the other: the server counts the questions and marks of the exam each time
      const full = noRoom(exam.totalMarks, used, +d.form.marks);
      if (full) { left.push({ ...d, failed: full }); setSent(i + 1); continue; }
      try { await api(`${EXAMS}/${exam._id}/questions`, { method: 'POST', body: { ...questionBody(d.form), displayOrder: d.n, allowDuplicate: true } }); used += +d.form.marks; } catch (e) { left.push({ ...d, failed: (e as Error).message }); }
      setSent(i + 1);
    }
    const kept = new Set(left.map((d) => d.id)), placed = new Set(drafts.filter((d) => !kept.has(d.id)).map((d) => d.form.image)), rest = [...(now.figurePool ?? []), ...pool.filter((p) => !placed.has(p.url))]; // the server keeps only what it gets, so what waited there before goes along
    if (pool.length && left.length < drafts.length) await api(`${EXAMS}/${exam._id}/figure-pool`, { method: 'PUT', body: { figurePool: rest } }).catch(() => {}); // the pictures only wait there to be chosen
    void client.invalidateQueries({ predicate: (q) => String(q.queryKey[1] ?? '').startsWith(EXAMS) });
    const saved = drafts.length - left.length; setSent(null); setDrafts(left);
    if (left.length) { setWhich('check'); toast({ title: `${plural(saved, 'question')} added, ${left.length} not`, description: 'What is left stays here, with the reason.', variant: 'destructive' }); } else { toast({ title: `${plural(saved, 'question')} added` }); go(`/super-admin/exams/${exam._id}`); }
  }
  return <>
    <Card>
      <Head title={`${plural(drafts.length, 'question')} read`} note={check.length ? `${check.length} need a look. Nothing is saved yet.` : 'Nothing is saved yet.'} />
      {key?.found && !key.applied && <p className="problem">The answers printed in the paper were not used: {key.reason}. Look at every answer.</p>}
      {drafts.length > room && <p className="problem">The exam has room for {plural(Math.max(0, room), 'question')} more. Take some away, or plan more questions in the exam first.</p>}
      {sent !== null && <Meter label="Saved" value={(sent / drafts.length) * 100} />}
      <div className="q-end"><Button busy={sent !== null} disabled={!drafts.length || stuck.length > 0 || drafts.length > room} onClick={() => void save()}>Add all to the exam</Button>{stuck.length > 0 && <p className="soft">First complete {stuck.length === 1 ? 'question' : 'questions'} {stuck.map((d) => d.n).join(', ')}.</p>}<Button look="quiet" disabled={sent !== null} onClick={again}>Read another file</Button></div>
    </Card>
    {check.length > 0 && <Segment label="Which questions" options={[{ value: 'all', label: `All (${drafts.length})` }, { value: 'check', label: `To check (${check.length})` }]} value={which} onChange={setWhich} />}
    {list.slice(0, first).map((d) => (
      <Card key={d.id} className="solved">
        <Head title={`Question ${d.n}`} note={[subjectName(d.form.subject), kindOf({ questionType: d.form.kind }).name].filter(Boolean).join(', ')}>{(d.wrong || d.note || d.failed) && <Chip tone={d.wrong || d.failed ? 'bad' : 'warn'}>Check it</Chip>}</Head>
        {[d.failed, d.wrong, d.note].filter(Boolean).slice(0, 2).map((t) => <p key={t} className="field-error">{t}</p>)}
        <Asked q={asQuestion(d.form, String(d.id))} /><Solved q={asQuestion(d.form, String(d.id))} />
        <div className="q-end"><Button look="plain" small icon={Pencil} disabled={sent !== null} onClick={() => setEdit(d)}>Change</Button><Button look="quiet" small icon={Trash2} disabled={sent !== null} onClick={() => setDrafts(drafts.filter((x) => x.id !== d.id))}>Take it away</Button></div>
      </Card>
    ))}
    {list.length > first && <Button look="plain" onClick={() => setFirst(first + STEP)}>Show {Math.min(STEP, list.length - first)} more</Button>}
    {edit && <QuestionWindow exam={exam._id} start={edit.form} title={`Question ${edit.n}`} subjects={subjects} pool={pool.filter((p) => p.url === edit.form.image || !drafts.some((d) => d.form.image === p.url))} onKeep={(form) => setDrafts(drafts.map((d) => (d.id === edit.id ? { ...d, form, note: '', failed: undefined } : d)))} close={() => setEdit(null)} />}
  </>;
}

export default function ExamPaper() {
  const { id } = useParams<{ id: string }>(), job = new URLSearchParams(useSearch()).get('job'), here = `/super-admin/exams/${id}/paper`, [, go] = useLocation(), exam = useData<OfficeExam>(`${EXAMS}/${id}`), [file, setFile] = useState<File | null>(null), [percent, setPercent] = useState<number | null>(null), [error, setError] = useState(''), stop = useRef(new AbortController());
  // the number of the reading stands in the address: after a reload the page finds it again
  const read = useApi<Job>(`${EXAMS}/${id}/questions/pdf-convert/jobs/${job}`, { enabled: Boolean(job), staleTime: Infinity, retry: 2, refetchInterval: (q) => (q.state.status === 'error' || q.state.data?.status === 'completed' ? false : 2500), refetchOnWindowFocus: false });
  useEffect(() => { const s = stop.current = new AbortController(); return () => s.abort(); }, []);
  const send = async () => {
    if (!file) { setError('Choose a file.'); return; }
    setPercent(0); setError('');
    try { const { jobId } = await sendFile<{ jobId: string }>(file, setPercent, stop.current.signal, { path: `${EXAMS}/${id}/questions/pdf-convert`, field: 'file', more: { fastMode: 'true' } }); setFile(null); go(`${here}?job=${jobId}`, { replace: true }); } catch (e) { if (!stop.current.signal.aborted) setError((e as Error).message); }
    setPercent(null);
  };
  const ready = read.data?.status === 'completed' ? read.data : undefined;
  return (
    <Sheet back={[`/super-admin/exams/${id}`, 'Questions of this exam']} title="From a printed paper" note={exam.data?.title}>
      {!exam.data ? <Card>{exam.isError ? <Failed what="The exam" onRetry={() => void exam.refetch()} /> : <Loading rows={4} label="Loading the exam" />}</Card>
        : ready ? <Read key={job} exam={exam.data} job={ready} again={() => go(here, { replace: true })} />
          : <Card>{job && !read.isError ? <><Loading rows={4} label="Reading the paper" /><p role="status"><b>Reading the paper.</b> {read.data?.progress} <span className="soft">It takes a few minutes. You can wait here.</span></p></>
            : <div className="part">{job && <p className="problem" role="alert">The paper was not read. {read.error?.message}</p>}<Upload label="Question paper" accept={['.pdf', '.doc', '.docx']} words="PDF or Word" maxMb={20} locked={percent !== null} items={file ? [{ id: 'f', name: file.name, bytes: file.size, percent: percent ?? undefined }] : []} error={error} onAdd={([f]) => { setFile(f); setError(''); }} onRemove={() => setFile(null)} onError={setError} />
              <p className="soft">AI reads the paper, and each reading costs a little. You check every question before it is saved. Each question counts 1 mark at first.</p><div className="two"><Button busy={percent !== null} onClick={() => void send()}>Read the paper</Button></div></div>}</Card>}
    </Sheet>
  );
}
