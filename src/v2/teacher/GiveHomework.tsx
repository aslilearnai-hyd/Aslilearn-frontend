import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useQueryClient } from '@tanstack/react-query';
import { format } from 'date-fns';
import { useLocation, useSearch } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { buildHomeworkSubjectOptions } from '@/lib/subject-names';
import { useSend } from '../data/api';
import { useOneFile } from '../data/one-file';
import { trouble } from '../data/trouble';
import { FILE_KINDS, FILE_MB, FILE_WORDS } from '../data/upload';
import { Sheet } from '../frame/Frame';
import { Button, Card } from '../kit/basics';
import { DateField } from '../kit/DateField';
import { TextArea, TextField } from '../kit/Field';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Upload } from '../kit/Upload';
import { toFirstMistake } from '../lib/first-mistake';
import { NoClass } from './Classes';
import { HAND_INS, HOMEWORK, useClasses, useOwnSubjects, type Subject } from './data';
import { forServer, wrongIn, type Draft } from './homework-rules';
import { shortName, type ClassRow } from './rules';
import '../shared/office.css';

function Form({ classes, subjects }: { classes: ClassRow[]; subjects: Subject[] }) {
  const asked = new URLSearchParams(useSearch()), [, go] = useLocation(), { toast } = useToast(), one = useOneFile(), client = useQueryClient();
  const numbers = [...new Set(classes.map((c) => c.classNumber))], first = numbers.length === 1 ? numbers[0] : '';
  const [draft, setDraft] = useState<Draft>(() => ({
    title: asked.get('title') ?? '', description: '', subject: '', topic: asked.get('topic') ?? '', date: format(new Date(), 'yyyy-MM-dd'), deadline: '',
      address: '',
    to: numbers.find((n) => n === asked.get('class')) ?? first,
  }));
  const [checked, setChecked] = useState(false), [problem, setProblem] = useState(''), form = useRef<HTMLFormElement>(null), [busy, setBusy] = useState(false);
  const options = buildHomeworkSubjectOptions(subjects, draft.to);
  // another class can bring another subject of the same name: what is no longer offered is not chosen
  const now = { ...draft, subject: options.find((o) => o.value === draft.subject)?.value ?? (options.length === 1 ? options[0].value : '') };
  const wrong = checked ? wrongIn(now, Boolean(one.file)) : {}, set = (more: Partial<Draft>) => { setDraft({ ...now, ...more }); setProblem(''); };
  const send = useSend<ReturnType<typeof forServer>>('POST', HOMEWORK, [HAND_INS]);

  const save = async () => {
    flushSync(() => { setChecked(true); setProblem(''); });
    if (toFirstMistake(form.current)) return;
    setBusy(true); setProblem('');
    try {
      const link = one.file ? await one.send(one.file) : now.address.trim();
      if (link) {
        await send.mutateAsync(forServer(now, link));
        toast({ title: 'The homework is given', description: now.title.trim() });
        go('/teacher/homework');
      }
    } catch (e) {
      one.failed();
      const { title, description } = trouble(e);
      setProblem(`${title}. ${description}`);
      void client.invalidateQueries({ predicate: (q) => String(q.queryKey[1]).startsWith(HAND_INS) }); // it may be there all the same
    }
    setBusy(false);
  };
  return (
    <Card>
      <form ref={form} className="long-form" noValidate onSubmit={(e) => { e.preventDefault(); void save(); }}>
        <TextField label="Title" value={now.title} error={wrong.title} maxLength={200} onChange={(e) => set({ title: e.target.value })} />
        <div className="two-fields">
          <Select
            label="Class" value={now.to} error={wrong.to} onChange={(to) => set({ to })} help="Homework goes to every section of the class."
            options={[
              ...numbers.map((n) => ({ value: n, label: `Class ${n} (${classes.filter((c) => c.classNumber === n).map(shortName).join(', ')})` })),
            ]}
          />
          <Select label="Subject" value={now.subject} error={wrong.subject} onChange={(subject) => set({ subject })} options={options} />
        </div>
        <TextField label="Chapter" help="Not needed." value={now.topic} maxLength={200} onChange={(e) => set({ topic: e.target.value })} />
        <TextArea label="What to do" help="Not needed." rows={4} value={now.description} maxLength={2000}
          onChange={(e) => set({ description: e.target.value })} />
        <div className="two-fields">
          <DateField label="First day" value={now.date} onChange={(date) => set({ date })} />
          <DateField label="Last day" value={now.deadline} error={wrong.deadline} min={new Date(`${now.date}T00:00`)}
            onChange={(deadline) => set({ deadline })} />
        </div>
        <Upload
          label="File for the students" accept={FILE_KINDS} words={FILE_WORDS} maxMb={FILE_MB} locked={busy} items={one.items} error={problem || wrong.file}
          onError={setProblem} onAdd={([f]) => { one.choose(f); set({ address: '' }); }} onRemove={() => one.choose()}
        />
        {!one.file && (
          <TextField
            label="Or its web address" type="url" placeholder="https://" help="For example a file on Google Drive that everybody may open."
            value={now.address} error={wrong.address} onChange={(e) => set({ address: e.target.value })}
          />
        )}
        <div><Button type="submit" busy={busy}>Give the homework</Button></div>
      </form>
    </Card>
  );
}

export default function GiveHomework() {
  const { classes, failed, retry } = useClasses(), own = useOwnSubjects(), { subjects } = own;
  return (
    <Sheet back={['/teacher/homework', 'Homework']} note="Your students see it at once.">
      {classes && !classes.length ? <NoClass />
        : !classes || !subjects ? (
          <Card>{failed || own.failed ? <Failed what="Your classes" onRetry={() => { retry(); own.retry(); }} />
            : <Loading label="Loading your classes" />}</Card>
        ) : subjects.length ? <Form classes={classes} subjects={subjects} />
        : <Card><Empty picture="books" title="You have no subject yet" text="The school office gives you your subjects. Then you can give homework." /></Card>}
    </Sheet>
  );
}
