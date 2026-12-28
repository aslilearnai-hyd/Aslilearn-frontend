import { useEffect, useRef, useState } from 'react';
import { format, parseISO } from 'date-fns';
import { ArrowLeft, Send } from 'lucide-react';
import { Link, useSearch } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { useSend } from '../data/api';
import { useOneFile } from '../data/one-file';
import { FILE_KINDS, FILE_MB, FILE_WORDS } from '../data/upload';
import { Sheet } from '../frame/Frame';
import { Boxes, Button, buttonClass, Card, Chip, Head, Row } from '../kit/basics';
import { TextArea } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { Upload } from '../kit/Upload';
import { dayKey, dueLabel } from '../lib/dates';
import { FileRow } from '../shared/FileRow';
import { homeworkFiles } from '../shared/lesson';
import { useHomework } from './data';
import { isOld, type Handed, type Work } from './rules';
import './work.css';

const LIST = '/student/homework';
const time = (d: string) => format(new Date(d), 'd MMM, h:mm aaa');
const place = (w: Work) => [w.subject?.name, w.chapter].filter(Boolean).join(', ');

/** What stands behind a homework: its last day, or the mark. */
function Mark({ work: { handed, deadline } }: { work: Work }) {
  if (handed) return handed.grade === undefined ? <Chip>Handed in</Chip> : <Chip tone="ok">{handed.grade} of 100</Chip>;
  const label = deadline ? dueLabel(deadline) : { text: 'No last day', tone: 'info' as const };
  return <Chip tone={label.tone}>{label.text}</Chip>;
}

const Group = ({ title, note, items }: { title: string; note?: string; items: Work[] }) => (items.length > 0 && (
  <Card>
    <Head title={title} note={note}><Chip>{items.length}</Chip></Head>
    <Boxes>{items.map((w) => (
      <Row key={w._id} href={`${LIST}?id=${w._id}`} title={w.title} note={place(w)}
        lead={<Thing name="notebook" tone={w.handed ? 'ok' : w.deadline ? dueLabel(w.deadline).tone : 'info'} />}><Mark work={w} /></Row>
    ))}</Boxes>
  </Card>
));

/** Choose a file, add a few words, hand in. Handing in again replaces the file; the mark stays. */
function HandIn({ work, onDone, onKeep }: { work: Work; onDone: () => void; onKeep?: () => void }) {
  const { toast } = useToast(), one = useOneFile();
  const [note, setNote] = useState(work.handed?.description ?? '');
  const [step, setStep] = useState<'sending' | 'saving'>();
  const [problem, setProblem] = useState('');
  const save = useSend<{ homeworkId: string; submissionLink: string; description: string }>('POST', '/api/student/homework-submission', ['/api/student/homework-submissions']);
  const here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);

  const choose = (f?: File) => { one.choose(f); setStep(undefined); setProblem(''); };
  const handIn = async () => {
    if (!one.file) { setProblem('Choose a file first. A clear photo of your notebook is fine.'); return; }
    setStep('sending'); setProblem('');
    try {
      const submissionLink = await one.send(one.file);
      if (!submissionLink) return;
      setStep('saving');
      await save.mutateAsync({ homeworkId: work._id, submissionLink, description: note.trim() });
      toast({ title: 'Handed in', description: work.title });
      onDone();
    } catch (e) {
      one.failed(); setStep(undefined); setProblem((e as Error).message);
      if (!here.current) toast({ variant: 'destructive', title: 'Not handed in', description: `${work.title}: ${(e as Error).message}` });
    }
  };

  return (
    <form className="hand-in" noValidate onSubmit={(e) => { e.preventDefault(); void handIn(); }}>
      <Upload label="Your work" hint="Take a photo of your notebook or choose a file" accept={FILE_KINDS} words={FILE_WORDS} maxMb={FILE_MB} locked={step === 'saving'}
        items={one.items} error={problem} onError={setProblem} onAdd={([f]) => choose(f)} onRemove={() => choose()} />
      <TextArea label="A note for your teacher" help="Not needed. Only when there is something to explain." value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
      <div className="hand-in-actions">
        <Button type="submit" icon={Send} busy={Boolean(step)}>{step ? 'Sending' : work.handed ? 'Replace my work' : 'Hand in'}</Button>
        {onKeep && step !== 'saving' && <Button look="quiet" onClick={() => { choose(); onKeep(); }}>Keep my file</Button>}
      </div>
    </form>
  );
}

function YourWork({ handed, onAgain }: { handed: Handed; onAgain?: () => void }) {
  const marked = handed.grade !== undefined;
  const older = handed.gradedAt && handed.gradedAt < handed.submittedAt;
  return (
    <>
      {marked && (
        <div className="grade">
          <p className="grade-number"><b>{handed.grade}</b> of 100</p>
          <div><h3>{handed.feedback || 'Your teacher gave marks without a comment.'}</h3>{handed.gradedAt && <p className="soft">Marked {time(handed.gradedAt)}{older ? ', before you handed in again' : ''}</p>}</div>
        </div>
      )}
      <Boxes><FileRow url={handed.submissionLink} title="Your file" note={[`Handed in ${time(handed.submittedAt)}`, handed.description].filter(Boolean).join('. ')} /></Boxes>
      {onAgain && <div className="card-actions"><Button look="plain" onClick={onAgain}>Hand in again</Button></div>}
    </>
  );
}

function One({ work, next }: { work: Work; next?: Work }) {
  const [again, setAgain] = useState(false);
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const files = homeworkFiles(work);
  const { handed, gone, deadline } = work;
  const days = [work.date && `Given on ${format(new Date(work.date), 'd MMMM')}.`, deadline && `Last day: ${format(parseISO(dayKey(deadline)), 'EEEE, d MMMM')}.`].filter(Boolean).join(' ');
  return (
    <Sheet title={work.title} note={place(work)} actions={<><Mark work={work} /><Link href={LIST} className={buttonClass('plain')}><ArrowLeft aria-hidden="true" />All homework</Link></>}>
      <Card>
        <Head title="What to do" note={days} />
        <p className="task-text">{gone ? 'Your teacher has taken this homework away. What you handed in is still here.' : work.description || (files.length ? 'Everything you need is in the file.' : 'Your teacher has written only the title. Ask in class if something is not clear.')}</p>
        {files.length > 0 && <Boxes>{files.map((url, i) => <FileRow key={url} url={url} title={files.length > 1 ? `File ${i + 1}` : 'Homework file'} />)}</Boxes>}
      </Card>
      <Card>
        <Head title={handed ? 'Your work' : 'Hand in your work'} note={!handed && work.late ? 'The last day is over. You can still hand it in.' : undefined} swap={handed && !again ? 'done' : 'form'} />
        {handed && !again ? <YourWork handed={handed} onAgain={gone ? undefined : () => setAgain(true)} /> : <HandIn work={work} onDone={() => setAgain(false)} onKeep={handed && (() => setAgain(false))} />}
      </Card>
      {handed && next && <Card><Head title="Next homework" /><Boxes><Row href={`${LIST}?id=${next._id}`} lead={<Thing name="notebook" />} title={next.title} note={place(next)}><Mark work={next} /></Row></Boxes></Card>}
    </Sheet>
  );
}

export default function Homework() {
  const id = new URLSearchParams(useSearch()).get('id');
  const { work, failed, retry } = useHomework();
  if (!work) return <Sheet><Card>{failed ? <Failed what="Your homework" onRetry={retry} /> : <Loading label="Loading your homework" />}</Card></Sheet>;
  const one = [...work.open, ...work.done].find((w) => w._id === id);
  const now = work.open.filter((w) => !isOld(w));
  if (one) return <One key={one._id} work={one} next={now.find((w) => w !== one)} />;
  return (
    <Sheet>
      {id && <Card role="alert"><h2>This homework is not there any more</h2><p className="soft">Your teacher may have removed it. This is all your homework.</p></Card>}
      {now.length > 0 ? <Group title="To do" items={now} />
        : <Card><Empty picture={work.done.length ? 'trophy' : 'notebook'} title={work.done.length ? 'All homework is done' : 'No homework yet'} text="New homework shows here with its last day." /></Card>}
      <Group title="Done" items={work.done} />
      <Group title="Still open from before" note="The last day was more than two weeks ago." items={work.open.filter((w) => isOld(w))} />
    </Sheet>
  );
}
