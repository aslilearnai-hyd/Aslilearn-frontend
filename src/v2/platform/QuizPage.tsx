import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useLocation, useParams } from 'wouter';
import { useApi, useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip, Head } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { Facts } from '../shared/Facts';
import { Bank, BankCard } from './Bank';
import { plain } from './content-rules';
import { useSave } from '../data/save';
import { forWhom, kindName, quizClass, type BankQuestion, type OfficeQuiz } from './quiz-form-rules';
import { QUIZZES, QuizWindow } from './QuizWindow';
import '../shared/office.css';

export default function QuizPage() {
  const { id } = useParams<{ id: string }>(), list = useData<OfficeQuiz[]>(QUIZZES), path = `${QUIZZES}/${id}/questions`, own = useApi<{ data: BankQuestion[]; source: 'quiz' | 'subject'; isBankQuiz: boolean; missingIds: number }>(path), change = useSave<{ add?: string[]; remove?: string[] }>('PUT', path, [QUIZZES]), [edit, setEdit] = useState(false), [adding, setAdding] = useState(false), [, go] = useLocation(), q = list.data?.find((x) => x._id === id), back = ['/super-admin/quizzes', 'All quizzes'] as [string, string];
  if (!q || !own.data) return <Sheet title={q?.title ?? 'Quiz'} back={back}><Card>{list.data && !q ? <Empty picture="bulb" title="This quiz is not here" text="It may have been deleted. Look for it in the list of quizzes." /> : list.isError || own.isError ? <Failed what="The quiz" onRetry={() => { void list.refetch(); void own.refetch(); }} /> : <Loading rows={6} label="Loading the quiz" />}</Card></Sheet>;
  const { data: questions, source, isBankQuiz, missingIds } = own.data, chosen = source === 'quiz';
  return (
    <Sheet back={back} title={q.title} note={q.description || undefined} actions={<><Button look="plain" icon={Pencil} onClick={() => setEdit(true)}>Change the quiz</Button>{!isBankQuiz && <Button icon={adding ? undefined : Plus} onClick={() => setAdding(!adding)}>{adding ? 'Done' : 'Add questions'}</Button>}</>}>
      <Card><Head title={isBankQuiz ? 'Five new questions every day' : chosen ? plural(questions.length, 'question') : 'No own questions yet'} note={isBankQuiz ? 'They come from the daily questions of the class.' : chosen ? undefined : questions.length ? 'Until you add some, students get questions of the subject. You see them below.' : 'Students cannot play it yet.'}><Chip tone={q.isActive ? 'ok' : 'warn'}>{q.isActive ? 'On' : 'Switched off'}</Chip></Head>
        <Facts items={[['Class', quizClass(q.classNumber)], ['Subject', q.subject && plain(q.subject.name)], ['For', forWhom(q)], ['How often', kindName(q)], ['Time', plural(q.duration, 'minute')], ['Points', String(q.points)]]} />{missingIds > 0 && <p className="problem">{plural(missingIds, 'question')} of this quiz {missingIds === 1 ? 'is' : 'are'} not there any more.</p>}</Card>
      {adding ? <Bank cls={/^\d+$/.test(q.classNumber ?? '') ? q.classNumber : ''} pick={{ has: new Set(chosen ? questions.map((x) => x._id) : []), busy: change.busy, add: (one) => change.run({ add: [one] }, 'The question is in the quiz') }} />
        : questions.map((x, i) => <BankCard key={x._id} q={x} title={`Question ${i + 1}`}>{chosen && !isBankQuiz && <Button look="quiet" small icon={Trash2} disabled={change.busy} onClick={() => change.run({ remove: [x._id] }, 'It is out of the quiz')}>Take it out</Button>}</BankCard>)}
      {edit && <QuizWindow quiz={q} onGone={() => go('/super-admin/quizzes')} close={() => setEdit(false)} />}
    </Sheet>
  );
}
