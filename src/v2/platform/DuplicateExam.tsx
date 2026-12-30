import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useLocation } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useSend } from '../data/api';
import { toFirstMistake } from '../lib/first-mistake';
import { Button } from '../kit/basics';
import { DateField } from '../kit/DateField';
import { TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { classWords, plural } from '../lib/text';
import { Facts } from '../shared/Facts';
import { nameOf, useBoards, useSchools } from './data';
import { classesOf, copiedExamId, copiedWindowOpen, duplicateBody, duplicateForm, duplicateMistakes, questionsOn, schoolIds, type DuplicateForm, type OfficeExam } from './exam-form-rules';
import '../shared/office.css';

const EXAMS = '/api/super-admin/exams';

type CopyAnswer = { data?: { exam?: { _id?: string; id?: string }; _id?: string; id?: string }; exam?: { _id?: string; id?: string }; _id?: string; id?: string };

/** Asks for the new name and window, then copies the exam, its questions and who it is for. */
export function DuplicateExam({ exam, questions, close }: { exam: OfficeExam; questions?: number; close: () => void }) {
  const [f, setForm] = useState<DuplicateForm>(() => duplicateForm(exam)), [wrong, setWrong] = useState<Partial<Record<keyof DuplicateForm, string>>>({}), [problem, setProblem] = useState(''), page = useRef<HTMLDivElement>(null), [, go] = useLocation(), { toast } = useToast(), boards = useBoards(), schools = useSchools().data ?? [];
  const whom = exam.isAllBoards ? 'All boards' : !exam.isSchoolSpecific ? `All schools of ${boards.nameOf(exam.board)}` : (() => { const ids = schoolIds(exam), one = schools.find((s) => s.id === ids[0]); return ids.length === 1 && one ? nameOf(one) : plural(ids.length, 'school'); })();
  const save = useSend<ReturnType<typeof duplicateBody>, CopyAnswer>('POST', `${EXAMS}/${exam._id}/duplicate`, [EXAMS]);
  const set = (part: Partial<DuplicateForm>) => { setForm((old) => ({ ...old, ...part })); setWrong((w) => Object.fromEntries(Object.entries(w).filter(([k]) => !(k in part)))); setProblem(''); };
  const count = questionsOn(exam, questions), openNow = copiedWindowOpen(f);
  function send() {
    flushSync(() => { setWrong(duplicateMistakes(f)); setProblem(''); });
    if (toFirstMistake(page.current)) return;
    save.mutate(duplicateBody(f), {
      onSuccess: (answer) => {
        const id = copiedExamId(answer);
        if (!id) { setProblem('The exam is copied, but its page could not be opened. Look for it in the list of exams.'); return; }
        toast({ title: 'The exam is copied' }); close(); go(`/super-admin/exams/${id}`);
      },
      onError: (x) => setProblem(x.message),
    });
  }
  return (
    <Window open side onOpenChange={close} title="Duplicate this exam" note={`A new exam from ${exam.title}.`} onSend={send} footer={<><Button look="plain" onClick={close}>Cancel</Button><Button type="submit" busy={save.isPending}>Duplicate this exam</Button></>}>
      <div ref={page} className="form-grid by-two">
        <div className="whole"><TextField label="Name" value={f.title} error={wrong.title} onChange={(e) => set({ title: e.target.value })} /></div>
        <DateField label="Opens on" value={f.fromDay} error={wrong.fromDay} onChange={(fromDay) => set({ fromDay, ...(!f.toDay && { toDay: fromDay }) })} /><TextField label="Opens at" type="time" value={f.fromTime} onChange={(e) => set({ fromTime: e.target.value })} />
        <DateField label="Closes on" value={f.toDay} error={wrong.toDay} onChange={(toDay) => set({ toDay })} /><TextField label="Closes at" type="time" value={f.toTime} onChange={(e) => set({ toTime: e.target.value })} />
        <div className="whole"><Facts items={[['Questions', plural(count, 'question')], ['Classes', classesOf(exam).map(classWords).join(', ') || 'None'], ['Board', exam.isAllBoards ? 'All boards' : boards.nameOf(exam.board)], ['Schools', whom]]} /></div>
        <p className="soft whole">The settings, questions, classes, board and schools are copied. Student attempts and results are not copied.</p>
        {openNow && <p className="heed whole" role="status">This window is open now. Students can see the copy as soon as it is made.</p>}
        {problem && <p className="problem" role="alert" tabIndex={-1}>{problem}</p>}
      </div>
    </Window>
  );
}
