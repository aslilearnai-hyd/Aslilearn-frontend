import { useDeferredValue, useState } from 'react';
import { Check, FileSpreadsheet, Plus } from 'lucide-react';
import { useApi, useData } from '../data/api';
import { Button, Card, Chip, Head } from '../kit/basics';
import { SearchBox } from '../kit/Field';
import { MathText } from '../kit/MathText';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { classWords, plural } from '../lib/text';
import { Asked, Solved } from '../shared/QuestionView';
import { FromFile } from '../shared/FromFile';
import { BANK_EXAMPLE, bankAsked, LEVELS, type BankQuestion } from './quiz-form-rules';
import { CLASSES, QUIZZES } from './QuizWindow';

const EACH = 25;
export function BankCard({ q, title, children }: { q: BankQuestion; title: string; children?: React.ReactNode }) {
  const asked = bankAsked(q);
  return <Card className="solved"><Head title={title} note={[q.classNumber && classWords(q.classNumber), q.category, q.sourceId].filter(Boolean).join(', ')}><Chip>{LEVELS.find((l) => l.value === q.difficulty)?.label ?? q.difficulty}</Chip></Head><Asked q={asked} /><Solved q={asked} />{q.explanation && <div className="why"><h3>Why</h3><p><MathText text={q.explanation} /></p></div>}{children && <div className="q-end">{children}</div>}</Card>;
}

/** The questions the daily quiz draws from. With `pick` they can be taken into a quiz. */
export function Bank({ cls, pick }: { cls?: string; pick?: { has: Set<string>; add: (id: string) => void; busy: boolean } }) {
  const [f, setFind] = useState({ classNumber: cls ?? '', category: '', difficulty: '', search: '' }), [page, setPage] = useState(1), [file, setFile] = useState(false), search = useDeferredValue(f.search.trim()), counts = useData<Record<string, number>>(`${QUIZZES}/bank-counts`), set = (part: Partial<typeof f>) => { setFind({ ...f, ...part }); setPage(1); };
  const { data, isError, isPlaceholderData, refetch } = useApi<{ data: BankQuestion[]; total: number; categories: string[] }>(`${QUIZZES}/bank-questions?${new URLSearchParams({ ...f, search, page: String(page), limit: String(EACH) })}`, { placeholderData: (old) => old }), pages = Math.ceil((data?.total ?? 0) / EACH), first = (page - 1) * EACH;
  return <>
    <Card>
      <Head title="Daily questions" note={counts.data && Object.keys(counts.data).length ? Object.entries(counts.data).map(([c, n]) => `${classWords(c)}: ${n.toLocaleString('en-IN')}`).join(', ') : 'Every day each class gets five new ones from here.'}>{!pick && <Button look="plain" icon={FileSpreadsheet} onClick={() => setFile(true)}>From a file</Button>}</Head>
      <div className="find-line"><SearchBox label="Words or number" value={f.search} onChange={(t) => set({ search: t })} /><Select hideLabel label="Class" options={[{ value: '', label: 'All classes' }, ...CLASSES]} value={f.classNumber} onChange={(classNumber) => set({ classNumber, category: '' })} />{(data?.categories.length ?? 0) > 0 && <Select hideLabel label="Topic" options={[{ value: '', label: 'All topics' }, ...data!.categories.map((value) => ({ value, label: value }))]} value={f.category} onChange={(category) => set({ category })} />}<Select hideLabel label="How hard" options={[{ value: '', label: 'All levels' }, ...LEVELS]} value={f.difficulty} onChange={(difficulty) => set({ difficulty })} /></div>
      {!data ? (isError ? <Failed what="The questions" onRetry={() => void refetch()} /> : <Loading rows={5} label="Loading the questions" />) : data.total ? <p className="soft" role="status">{plural(data.total, 'question')}</p> : <Empty picture="bulb" title="No questions here" text={f.search || f.category || f.difficulty || f.classNumber ? 'Try other words or another filter.' : 'Upload the first ones from an Excel file.'} />}
    </Card>
    <div aria-busy={isPlaceholderData} className="long-form">{data?.data.map((q, i) => <BankCard key={q._id} q={q} title={`Question ${first + i + 1}`}>{pick && (pick.has.has(q._id) ? <Chip tone="ok"><Check aria-hidden="true" />In this quiz</Chip> : <Button look="plain" small icon={Plus} disabled={pick.busy} onClick={() => pick.add(q._id)}>Take it into the quiz</Button>)}</BankCard>)}</div>
    {pages > 1 && <nav className="q-end" aria-label="Pages"><Button look="plain" disabled={page === 1} onClick={() => setPage(page - 1)}>Before</Button><span>Page {page} of {pages}</span><Button look="plain" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button></nav>}
    {file && <FromFile<{ data: { imported: number; skipped: number; skippedExamples: { row: number; reason: string }[] } }> title="Daily questions from a file" note="Classes 6 to 10. A question with the same number is replaced." example={{ name: 'daily-questions-example.csv', rows: BANK_EXAMPLE }} to={{ path: `${QUIZZES}/bank-upload`, maxMb: 20 }} read={({ data: d }) => ({ said: `${plural(d.imported, 'question')} added`, wrong: [...d.skippedExamples.map((s) => `Line ${s.row}: ${s.reason}`), ...(d.skipped > d.skippedExamples.length ? [`And ${d.skipped - d.skippedExamples.length} more`] : [])] })} refresh={QUIZZES} close={() => setFile(false)} />}
  </>;
}
