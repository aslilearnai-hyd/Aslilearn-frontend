import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useToast } from '@/hooks/use-toast';
import { ApiError, useSend } from '../data/api';
import { toFirstMistake } from '../lib/first-mistake';
import { Button } from '../kit/basics';
import { Window } from '../kit/Overlay';
import { EXAMS } from './Exams';
import { noRoom } from './exam-form-rules';
import { questionBody, questionForm, questionMistakes, type OfficeQuestion, type QuestionForm, type QuestionMistakes } from './question-form-rules';
import { QuestionFields, type Picture } from './QuestionFields';

/** One question in its own window, for the exam (`onSave` empty) or for a list that is not saved yet. */
export function QuestionWindow({ exam, question, start, title, subjects, texts, pool, marks, onKeep, close }: {
  exam: string; question?: OfficeQuestion; start?: QuestionForm; title: string; subjects: string[]; texts?: { id: string; text: string }[]; pool?: Picture[]; /** Marks of the exam: in all, and used by its questions. */ marks?: { whole?: number; used: number }; onKeep?: (form: QuestionForm) => void; close: () => void;
}) {
  const [f, setForm] = useState(() => start ?? questionForm(question, subjects[0])), [wrong, setWrong] = useState<QuestionMistakes>({}), [problem, setProblem] = useState<{ text: string; twice: boolean } | null>(null), body = useRef<HTMLDivElement>(null), { toast } = useToast();
  const save = useSend<object>(question ? 'PUT' : 'POST', question ? `${EXAMS}/${exam}/questions/${question._id}` : `${EXAMS}/${exam}/questions`, [EXAMS]);
  const send = (again: boolean, twice = false) => {
    flushSync(() => { setWrong(questionMistakes(f)); setProblem(null); });
    if (toFirstMistake(body.current)) return;
    if (onKeep) { onKeep(f); close(); return; }
    const full = marks && noRoom(marks.whole, marks.used - (question?.marks ?? 0), +f.marks);
    if (full) { setProblem({ text: full, twice: false }); return; }
    save.mutate({ ...questionBody(f), ...(twice && { allowDuplicate: true }) }, {
      onSuccess: () => { toast({ title: question ? 'The question is saved' : 'The question is added' }); if (!again) { close(); return; } setForm({ ...questionForm(undefined, f.subject), kind: f.kind === 'assertion_reason' ? 'mcq' : f.kind, marks: f.marks, minus: f.minus, chapter: f.chapter, section: f.section, ...(f.sharedKind === 'case' && { shared: f.shared, sharedId: f.sharedId, sharedKind: 'case' }) }); body.current?.closest('.window-body')?.scrollTo({ top: 0 }); },
      onError: (e) => setProblem({ text: e instanceof ApiError && e.status === 409 ? 'This question is in the exam already.' : e.message, twice: e instanceof ApiError && e.status === 409 }),
    });
  };
  return (
    <Window open side onOpenChange={close} title={title} footer={<>{problem && <p className="problem" role="alert">{problem.text}{problem.twice && <> <Button look="quiet" small onClick={() => send(false, true)}>Add it a second time</Button></>}</p>}
      <Button look="plain" onClick={close}>Cancel</Button>{!question && !onKeep && <Button look="plain" busy={save.isPending} onClick={() => send(true)}>Add, then the next</Button>}<Button busy={save.isPending} onClick={() => send(false)}>{question || onKeep ? 'Save' : 'Add the question'}</Button></>}>
      <div ref={body}><QuestionFields form={f} wrong={wrong} subjects={subjects} texts={texts} pool={pool} onChange={(next) => { setForm(next); setWrong((w) => Object.fromEntries(Object.entries(w).filter(([k]) => next[k as keyof QuestionForm] === f[k as keyof QuestionForm]))); }} /></div>
    </Window>
  );
}
