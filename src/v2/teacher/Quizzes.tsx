import { Link } from 'wouter';
import { Sheet } from '../frame/Frame';
import { Boxes, buttonClass, Card, Chip, Row } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { plural } from '../lib/text';
import { NoClass } from './Classes';
import { useClasses } from './data';
import { quizLines } from './quiz-rules';
import { useQuizzes } from './quiz-data';
import { shortName } from './rules';

export default function Quizzes() {
  const { classes, pupils, failed, noPupils, retry } = useClasses(), { data, isError, refetch } = useQuizzes();
  if (classes && !classes.length) return <Sheet><NoClass /></Sheet>;
  return (
    <Sheet note="Short tests that you make for your classes." actions={<Link href="/teacher/quizzes/new" className={buttonClass()}>Make a quiz</Link>}>
      <Card>
        {!data || !classes || !pupils ? (isError || failed || noPupils ? <Failed what="Your quizzes" onRetry={() => { retry(); void refetch(); }} />
          : <Loading rows={5} label="Loading your quizzes" />)
          : !data.length ? <Empty picture="practice" title="No quiz yet" text="Write the questions yourself, or take them from an AI worksheet." />
          : <Boxes first={12}>{data.map((z) => {
              const lines = quizLines(z, pupils), done = lines.filter((l) => l.last).length, to = classes.filter((c) => z.assignedClasses.includes(c._id));
              return (
                <Row key={z._id} href={`/teacher/quizzes/${z._id}`} lead={<Thing name="practice" />} title={z.title}
                  note={[z.isDriveQuiz ? 'On another website' : plural(z.questions.length, 'question'), plural(z.duration, 'minute'),
                    to.length > 0 && `Class ${to.map(shortName).join(', ')}`].filter(Boolean).join(', ')}>
                  <Chip tone={z.assignedClasses.length ? 'info' : 'warn'}>{z.assignedClasses.length ? `${done} of ${lines.length} did it`
                    : 'No class has it'}</Chip>
                </Row>
              );
            })}</Boxes>}
      </Card>
    </Sheet>
  );
}
