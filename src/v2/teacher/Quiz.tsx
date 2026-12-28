import { useState } from 'react';
import { Users } from 'lucide-react';
import { useParams } from 'wouter';
import { useSave } from '../data/save';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip, Head, Stats } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { DataTable } from '../kit/DataTable';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { dayWords } from '../lib/dates';
import { plural } from '../lib/text';
import { Questions } from '../shared/ExamReview';
import { useClasses } from './data';
import { Person } from './Person';
import { quizLines, quizTold, worth, type Quiz as Row, type QuizLine } from './quiz-rules';
import { QUIZZES, useQuizzes } from './quiz-data';
import { longName, shortName, type ClassRow } from './rules';

function Classes({ quiz, classes, close }: { quiz: Row; classes: ClassRow[]; close: () => void }) {
  const [on, setOn] = useState(() => classes.filter((c) => quiz.assignedClasses.includes(c._id)).map((c) => c._id));
  const save = useSave<{ classIds: string[] }>('POST', `/api/teacher/quizzes/${quiz._id}/assign`, [QUIZZES]);
  const foreign = quiz.assignedClasses.filter((id) => !classes.some((c) => c._id === id)).length;
  return (
    <Window open onOpenChange={close} title="Which classes have this quiz?" note="A class you take away does not see it any more. Its results stay here."
      footer={<><Button look="plain" onClick={close}>Cancel</Button>
        <Button busy={save.busy} onClick={() => save.run({ classIds: on }, on.length ? 'The classes are saved' : 'No class has the quiz now',
          close)}>Save</Button></>}>
      <Choices many short label="Your classes" value={on} onChange={setOn} options={classes.map((c) => ({ value: c._id, title: longName(c) }))}
        help={foreign ? `It is also in ${plural(foreign, 'class', 'classes')} you do not teach any more. Saving takes it away there.` : undefined} />
    </Window>
  );
}

const LIST: [string, string] = ['/teacher/quizzes', 'Quizzes'];
export default function Quiz() {
  const { id } = useParams<{ id: string }>(), { classes, pupils, failed, noPupils, retry } = useClasses(), quizzes = useQuizzes(),
    [change, setChange] = useState(false);
  const quiz = quizzes.data?.find((z) => z._id === id);
  if (!quiz || !classes || !pupils) {
    return (
      <Sheet title="Quiz" back={LIST}><Card>
        {quizzes.isError || failed || noPupils ? <Failed what="The quiz" onRetry={() => { retry(); void quizzes.refetch(); }} />
          : quizzes.data && !quiz && !quizzes.isFetching ? <Empty picture="practice" title="This quiz is not one of yours"
            text="All your quizzes are on one page." />
            : <Loading rows={5} label="Loading the quiz" />}
      </Card></Sheet>
    );
  }
  const lines = quizLines(quiz, pupils), done = lines.filter((l) => l.last), max = worth(quiz), told = quizTold(quiz, lines),
    to = classes.filter((c) => quiz.assignedClasses.includes(c._id));
  const scores = done.flatMap((l) => (typeof l.last?.score === 'number' ? [l.last.score] : [])),
    mean = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null;
  return (
    <Sheet title={quiz.title} back={LIST} note={[plural(quiz.duration, 'minute'), `made on ${dayWords(quiz.createdAt)}`].join(', ')}
      actions={<Button icon={Users} onClick={() => setChange(true)}>Change the classes</Button>}>
      <Stats items={[
        { value: `${done.length} of ${lines.length}`, title: 'Did it', note: to.length ? `Class ${to.map(shortName).join(', ')}` : 'No class has it now',
          picture: 'people' },
        { value: mean === null || !max ? '–' : `${Math.round((mean / max) * 100)}%`, title: 'Average', note: max ? `Of ${plural(max, 'point')}` : 'No points',
          picture: 'chart' },
      ]} />
      <Card>
        <Head title="Results" note="The last try of each student. The server keeps only that one." />
        <DataTable<QuizLine> label="Results" rows={lines} rowKey={(l) => l.pupil._id}
          empty={<Empty picture="people" title="No class has this quiz" text="Choose the classes, then their students see it at once." />} columns={[
            { key: 'name', head: 'Student', sort: (l) => l.pupil.fullName, cell: (l) => <Person of={l.pupil} /> },
            { key: 'points', head: 'Points', sort: (l) => l.last?.score ?? -1,
              cell: (l) => (!l.last ? <Chip tone="info">Not yet</Chip> : l.last.score === null || !max ? 'Done' : `${l.last.score} of ${max}`) },
            { key: 'day', head: 'Day', sort: (l) => l.last?.completedAt, cell: (l) => dayWords(l.last?.completedAt, '–') },
          ]} />
      </Card>
      {quiz.isDriveQuiz ? <Card><Empty picture="globe" title="This quiz is on another website" text="Its questions and answers are kept there.">
          {quiz.driveLink && <a href={quiz.driveLink} target="_blank" rel="noreferrer" className="link">Open the quiz</a>}</Empty></Card>
        : <Questions all={told} order="As in the quiz" />}
      {change && <Classes quiz={quiz} classes={classes} close={() => setChange(false)} />}
    </Sheet>
  );
}
