import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Plus } from 'lucide-react';
import { Redirect, useLocation, useSearch } from 'wouter';
import { useData, useSend } from '../data/api';
import { useUser } from '../data/session';
import { Sheet } from '../frame/Frame';
import { Boxes, Button, Card, Chip, Head, Row, Stats } from '../kit/basics';
import { Segment } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { DoneRow, resultPath } from './DoneRow';
import { useExams, useRanks, useResults } from './data';
import { spent } from '../lib/text';
import { examLists, examNote, examSubjects, examTitle, ofSubject, standing } from './exam-rules';
import './exams.css';
import type { Exam } from '../shared/exam';
import { examState, mustHandIn, type Result } from './rules';

const day = (d: string) => format(new Date(d), 'EEE, d MMM'), time = (d: string) => format(new Date(d), 'h:mm aaa');
const open = (e: Exam) => `/student/exam?id=${e._id}`;
const NO_EXAMS: Exam[] = [], NO_RESULTS: Result[] = [];

/** How long it is open, or how it stands. */
function Mark({ exam: e }: { exam: Exam }) {
  if (mustHandIn(e)) return <Chip tone="bad">Hand in now</Chip>;
  if (e.hasInProgressDraft) return <Chip tone="warn">{spent(e.draftRemainingSeconds ?? 0)} left</Chip>;
  if (e.b2cPastPractice || e.hideAvailabilityDates) return <Chip>Practice</Chip>;
  return <Chip tone="warn">Until {day(e.endDate)}, {time(e.endDate)}</Chip>;
}
const OpenRow = ({ exam: e }: { exam: Exam }) => (
  <Row href={open(e)} lead={<Thing name="paper" tone={e.hasInProgressDraft ? 'warn' : 'info'} />} title={examTitle(e.title)} note={`${e.hasInProgressDraft ? 'Started. ' : ''}${examNote(e)}`}><Mark exam={e} /></Row>
);
/** People without a school make a practice exam from saved questions. Nothing is written by AI here. */
function Make({ onMade }: { onMade: (id: string) => void }) {
  const cls = useUser().classNumber, [board, setBoard] = useState('CBSE'), [subject, setSubject] = useState(''), [topic, setTopic] = useState(''), [count, setCount] = useState('10');
  const names = (more: Record<string, string>) => `/api/ai-generator/topic-taxonomy?${new URLSearchParams({ board, classLabel: `Class ${cls}`, ...more, v: '8' })}`;
  const subjects = useData<{ subjects?: string[] }>(names({})), topics = useData<{ topics?: string[] }>(names({ subject }), { enabled: Boolean(subject) });
  const make = useSend<{ board: string; subject: string; topic: string; questionCount: number; classNumber?: string }, { data: { examId: string } }>('POST', '/api/student/exams/generate-personal', ['/api/student/exams']);
  const list = (all: string[] = []) => [...new Set(all)].map((value) => ({ value, label: value }));
  if (subjects.isError && !subjects.data) return <Failed what="The subjects" onRetry={() => void subjects.refetch()} />;
  return (
    <form className="exam-make" onSubmit={(e) => { e.preventDefault(); make.mutate({ board, subject, topic, questionCount: Number(count), classNumber: cls }, { onSuccess: ({ data }) => onMade(data.examId) }); }}>
      <Segment showLabel label="Course" options={[{ value: 'CBSE', label: 'CBSE' }, { value: 'IIT', label: 'IIT' }]} value={board} onChange={(v) => { setBoard(v); setSubject(''); setTopic(''); }} />
      <Select label="Subject" options={list(subjects.data?.subjects)} value={subject} onChange={(v) => { setSubject(v); setTopic(''); }} placeholder={subjects.isPending ? 'Loading' : 'Choose'} />
      <Select label="Topic" options={list(topics.data?.topics)} value={topic} onChange={setTopic} disabled={!subject} placeholder={subject && topics.isPending ? 'Loading' : 'Choose'} />
      <Segment showLabel label="Number of questions" options={['10', '15', '20'].map((value) => ({ value, label: value }))} value={count} onChange={setCount} />
      {make.isError && <p className="problem" role="alert">{make.error.message}</p>}
      <Button type="submit" disabled={!subject || !topic} busy={make.isPending}>Make the exam</Button>
    </form>
  );
}

export default function Exams() {
  const exams = useExams(), results = useResults(), ranks = useRanks(), alone = Boolean(useUser().isIndividualAccount);
  const query = new URLSearchParams(useSearch()), [, go] = useLocation(), id = query.get('examId'), making = alone && query.get('generate') === '1';
  const [subject, setSubject] = useState('');
  const given = exams.data ?? NO_EXAMS, had = results.data ?? NO_RESULTS;
  const lists = useMemo(() => examLists(given, had, ranks.data), [given, had, ranks.data]), all = standing(lists.done), names = examSubjects(given);
  if (!exams.data || !results.data) {
    const failed = exams.isError || results.isError;
    return <Sheet><Card>{failed ? <Failed what="Your exams" onRetry={() => { void exams.refetch(); void results.refetch(); }} /> : <Loading rows={5} label="Loading your exams" />}</Card></Sheet>;
  }
  // links of Home, the calendar and the bell name an exam: it opens, or its result
  const wanted = given.find((e) => e._id === id), taken = lists.done.find((d) => d.examId === id), state = wanted && examState(wanted, had);
  if (wanted && state === 'open') return <Redirect to={open(wanted)} replace />;
  if (taken) return <Redirect to={resultPath(taken.tries[0])} replace />;
  const shown = (e: Exam) => ofSubject(e, subject), ready = lists.open.filter(shown), coming = lists.coming.filter(shown), missed = lists.missed.filter(shown);
  const done = lists.done.filter((d) => { const e = given.find((x) => x._id === d.examId); return !subject || (e && ofSubject(e, subject)); });
  return (
    <Sheet actions={alone && <Button icon={Plus} onClick={() => go('/student-exams?generate=1')}>Make a practice exam</Button>}>
      {id && <Card role="alert"><h2>{wanted ? examTitle(wanted.title) : 'This exam is not there any more'}</h2><p className="soft">{state === 'coming' ? `It opens on ${day(wanted!.startDate)} at ${time(wanted!.startDate)}.` : state === 'empty' ? 'Its questions are not there yet. Come back later.' : state === 'over' ? `${wanted!.hasInProgressDraft ? 'You started it, but it was not handed in. ' : ''}The last day was ${day(wanted!.endDate)}. Ask your teacher if you missed it.` : 'Your school may have removed it. These are all your exams.'}</p></Card>}
      {names.length > 1 && given.length > 5 && <div className="filter"><Select label="Subject" options={[{ value: '', label: 'All subjects' }, ...names]} value={subject} onChange={setSubject} /></div>}
      <Card>
        <Head title="Open now">{ready.length > 0 && <Chip tone="warn">{ready.length}</Chip>}</Head>
        {ready.length ? <Boxes>{ready.map((e) => <OpenRow key={e._id} exam={e} />)}</Boxes> : <Empty picture="paper" title="No exam is open" text={coming.length ? `The next one opens on ${day(coming[0].startDate)}.` : 'New exams show here on their first day.'} />}
      </Card>
      {coming.length > 0 && <Card><Head title="Coming up"><Chip>{coming.length}</Chip></Head><Boxes>{coming.map((e) => <Row key={e._id} lead={<Thing name="calendar" />} title={examTitle(e.title)} note={examNote(e)}><Chip>Opens {day(e.startDate)}, {time(e.startDate)}</Chip></Row>)}</Boxes></Card>}
      {all && !subject && <Stats items={[
        { value: String(all.exams), title: 'Exams done', note: 'So far', picture: 'certificate' }, { value: `${all.percent}%`, title: 'Right answers', note: 'On average', picture: 'chart' },
        ...(all.percentile !== null ? [{ value: `${all.percentile}%`, title: 'Your place', note: 'This share of students has your marks or less', picture: 'trophy' as const }] : []),
      ]} />}
      {done.length > 0 && <Card><Head title="Done"><Chip>{done.length}</Chip></Head><Boxes>{done.map((d) => <DoneRow key={d.examId} taken={d} />)}</Boxes></Card>}
      {missed.length > 0 && <Card><Head title="Missed" note="These are closed. Ask your teacher if you need another chance." /><Boxes first={4}>{missed.map((e) => <Row key={e._id} lead={<Thing name="paper" />} title={examTitle(e.title)} note={examNote(e)}><Chip>{e.hasInProgressDraft ? 'Not handed in' : 'Closed'} {day(e.endDate)}</Chip></Row>)}</Boxes></Card>}
      <Window open={making} onOpenChange={() => go('/student-exams', { replace: true })} title="Make a practice exam" note="From questions of your class that are saved already.">{making && <Make onMade={(made) => go(`/student/exam?id=${made}`)} />}</Window>
    </Sheet>
  );
}
