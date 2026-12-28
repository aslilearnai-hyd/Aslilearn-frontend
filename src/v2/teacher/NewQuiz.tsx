import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { Plus, Trash2 } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { buildHomeworkSubjectOptions } from '@/lib/subject-names';
import { useSave } from '../data/save';
import { Sheet } from '../frame/Frame';
import { useReach } from '../frame/reach';
import { Button, buttonClass, Card, Head } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { TextArea, TextField } from '../kit/Field';
import { Select } from '../kit/Select';
import { Sure } from '../kit/Sure';
import { Empty, Failed, Loading } from '../kit/States';
import { toFirstMistake } from '../lib/first-mistake';
import { plural } from '../lib/text';
import { OptionsEdit } from '../shared/OptionsEdit';
import { NoClass } from './Classes';
import { useClasses, useOwnSubjects, type Subject } from './data';
import { emptyQuestion, quizBody, wrongInQuiz, type NewQuestion, type NewQuiz as Draft } from './quiz-rules';
import { QUIZZES, type FromTool } from './quiz-data';
import { longName, type ClassRow } from './rules';
import '../shared/office.css';

const MAKER = '/teacher/tools/worksheet-mcq-generator';
function Form({ classes, subjects, from, draft }: { classes: ClassRow[]; subjects: Subject[]; from?: FromTool; draft?: Draft }) {
  const options = buildHomeworkSubjectOptions(subjects, from?.classNumber),
    first = options.find((o) => o.label.toLowerCase() === from?.subject.toLowerCase()) ?? (options.length === 1 ? options[0] : undefined);
  const [f, setForm] = useState<Draft>(() => draft ?? {
    title: from?.title ?? '', subject: first?.value ?? '', minutes: '10', classes: [], questions: from?.questions.length ? from.questions : [emptyQuestion()],
  });
  // kept with this place in the history: Back and a reload bring it again
  useEffect(() => { const wait = setTimeout(() => window.history.replaceState({ ...window.history.state, draft: f }, ''), 300);
    return () => clearTimeout(wait); }, [f]);
  const [checked, setChecked] = useState(false), form = useRef<HTMLFormElement>(null), wrong = checked ? wrongInQuiz(f) : { at: {} }, reach = useReach(),
    [, go] = useLocation();
  const set = (more: Partial<Draft>) => setForm((old) => ({ ...old, ...more })),
    question = (i: number, more: Partial<NewQuestion>) => set({ questions: f.questions.map((q, n) => (n === i ? { ...q, ...more } : q)) });
  const save = useSave<ReturnType<typeof quizBody>, { data: { _id: string } }>('POST', '/api/teacher/quizzes', [QUIZZES]);
  const send = () => {
    flushSync(() => setChecked(true));
    if (toFirstMistake(form.current)) return;
    save.run(quizBody(f), { title: 'The quiz is ready', description: f.classes.length ? 'Your students see it now.' : 'No class has it yet.' },
      (r) => go(`/teacher/quizzes/${r.data._id}`, { replace: true }));
  };
  return (
    <form ref={form} className="long-form" noValidate onSubmit={(e) => { e.preventDefault(); send(); }}>
      <Card><div className="long-form">
        <TextField label="Name of the quiz" value={f.title} error={wrong.title} maxLength={150} onChange={(e) => set({ title: e.target.value })} />
        <div className="two-fields">
          <Select label="Subject" value={f.subject} error={wrong.subject} options={options} onChange={(subject) => set({ subject })} />
          <TextField label="Minutes" inputMode="numeric" value={f.minutes} error={wrong.minutes}
            onChange={(e) => set({ minutes: e.target.value.replace(/\D/g, '').slice(0, 3) })} />
        </div>
        <Choices many short label="Which classes get it?" help="They see it at once. You can also choose them later." value={f.classes}
          onChange={(v) => set({ classes: v })}
          options={classes.map((c) => ({ value: c._id, title: longName(c) }))} />
      </div></Card>
      <Head title="Questions" swap={String(f.questions.length)} />
      {f.questions.map((q, i) => (
        <Card key={q.id}>
          <Head title={`Question ${i + 1}`}>
            {f.questions.length > 1 && <Sure yes="Remove" busy={false} title={`Remove question ${i + 1}?`}
              note={q.text.trim() || 'Nothing is written in it yet.'}
              trigger={<Button look="quiet" small icon={Trash2} aria-label={`Remove question ${i + 1}`}>Remove</Button>}
              run={(done) => { done(); set({ questions: f.questions.filter((x) => x !== q) }); }} />}
          </Head>
          <div className="long-form">
            <TextArea label="Question" rows={2} value={q.text} error={wrong.at[i]?.text} onChange={(e) => question(i, { text: e.target.value })} />
            <OptionsEdit options={q.options} error={wrong.at[i]?.options} onChange={(o) => question(i, { options: o })} />
            <TextField label="Why it is right" help="Not needed. Students read it after the quiz." value={q.why}
              onChange={(e) => question(i, { why: e.target.value })} />
          </div>
        </Card>
      ))}
      <div className="form-end">
        <Button look="plain" icon={Plus} onClick={() => set({ questions: [...f.questions, emptyQuestion()] })}>One more question</Button>
        {!from && reach(MAKER) && <Link href={MAKER} className={buttonClass('plain')}>Take them from an AI worksheet</Link>}
        <Button type="submit" busy={save.busy}>Save the quiz with {plural(f.questions.length, 'question')}</Button>
      </div>
      <p className="soft">The questions cannot be changed after saving. Read them once more.</p>
    </form>
  );
}

export default function NewQuiz() {
  const { classes, failed, retry } = useClasses(), own = useOwnSubjects(),
    { quiz: from, draft } = (window.history.state ?? {}) as { quiz?: FromTool; draft?: Draft };
  return (
    <Sheet back={['/teacher/quizzes', 'Quizzes']} note={from ? `${plural(from.questions.length,
      'question')} from your worksheet. Read them, change them, choose the classes.` : 'Questions with answers to choose from.'}>
      {classes && !classes.length ? <NoClass />
        : !classes || !own.subjects ? <Card>{failed || own.failed ? <Failed what="Your classes" onRetry={() => { retry(); own.retry(); }} />
          : <Loading label="Loading your classes" />}</Card>
        : own.subjects.length ? <Form classes={classes} subjects={own.subjects} from={from} draft={draft} />
        : <Card><Empty picture="books" title="You have no subject yet" text="The school office gives you your subjects. Then you can make a quiz." /></Card>}
    </Sheet>
  );
}
