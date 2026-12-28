import { useMemo } from 'react';
import { ListChecks } from 'lucide-react';
import { Link, useLocation, useParams, useSearch } from 'wouter';
import { Sheet } from '../frame/Frame';
import { useReach } from '../frame/reach';
import { Button, buttonClass, Card } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import type { Answer } from '../shared/answer-parts';
import type { Form } from '../shared/tool-form';
import { ToolMaker } from '../shared/ToolMaker';
import { useClasses, useSubjects } from './data';
import { fromMade } from './quiz-rules';
import type { FromTool } from './quiz-data';
import { TOOLS, toolsFor } from './tool-list';

const ALL = '/teacher/tools';
/** A worksheet or paper with questions to choose from can become a quiz. */
function ToQuiz({ form, made }: { form: Form; made: Answer }) {
  const [, go] = useLocation(), questions = fromMade(made);
  if (!questions.length) return null;
  const quiz: FromTool = { title: form.topic, subject: form.subject, classNumber: form.grade.replace(/\D/g, ''), questions };
  return <Button small icon={ListChecks} onClick={() => go('/teacher/quizzes/new', { state: { quiz } })}>Make a quiz</Button>;
}

/** One AI tool for the own subjects. A class in the address, or else the first own class, is chosen already. */
export default function TeacherTool() {
  const id = useParams<{ toolType: string }>().toolType, tool = TOOLS.find((t) => t.id === id), asked = new URLSearchParams(useSearch()).get('class');
  const reach = useReach(), subjects = useSubjects(), { classes, failed } = useClasses(),
    names = useMemo(() => subjects.data?.map((s) => s.name), [subjects.data]);
  const number = asked ?? classes?.[0]?.classNumber, wait = !names || (!classes && !failed && !asked);
  if (!tool || (names && !toolsFor(names).includes(tool))) {
    return (
      <Sheet title="AI tool"><Card><Empty picture="bulb" title={tool ? 'Not for your subjects' : 'This tool is no longer here'}
        text="All your tools are on one page.">
        <Link href={ALL} className={buttonClass()}>All AI tools</Link>
      </Empty></Card></Sheet>
    );
  }
  return (
    <Sheet title={tool.name} note={tool.text} back={[ALL, 'AI tools']}>
      {wait ? <Card>{subjects.isError ? <Failed what="Your subjects" onRetry={() => void subjects.refetch()} />
        : <Loading label="Loading your subjects" />}</Card> : (
        <ToolMaker
          key={tool.id} tool={tool} send="/api/teacher/ai/generate-content" all={ALL} own={names} first={number && `Class ${number}`} office
          ready="/api/teacher/ai/topics-with-content" advice="Made with AI. Read it before you use it in class."
          next={reach('/teacher/quizzes/new') ? (form, made) => <ToQuiz form={form} made={made} /> : undefined}
        />
      )}
    </Sheet>
  );
}
