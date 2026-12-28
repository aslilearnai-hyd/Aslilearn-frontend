import { Sparkles } from 'lucide-react';
import { Link, useLocation, useParams } from 'wouter';
import { resolveStudentAiApiToolType } from '@/lib/student-ai-tool-routes';
import { resolveStudentCurriculumGradeLevel } from '@/lib/school-program';
import { useUser } from '../data/session';
import { Sheet } from '../frame/Frame';
import { buttonClass, Card } from '../kit/basics';
import { Segment } from '../kit/Field';
import { Empty } from '../kit/States';
import { TOOLS } from '../shared/student-tools';
import { PRACTICE, WHOLE, type Form } from '../shared/tool-form';
import { ToolMaker } from '../shared/ToolMaker';
import { useTools } from './AiTools';
import { useVidya, vidyaLink } from './vidya';

const ask = (f: Form) => vidyaLink(`Help me understand "${f.part !== WHOLE ? f.part : f.topic}" from ${f.subject}.`);

/** One AI tool: choose, make, learn. Old addresses keep working. */
export default function AiTool() {
  const id = resolveStudentAiApiToolType(useParams<{ toolType: string }>().toolType), tool = TOOLS.find((t) => t.id === id), { tools, ready, failed } = useTools();
  const [, go] = useLocation(), vidya = useVidya(), fixed = resolveStudentCurriculumGradeLevel(useUser()), both = tools.filter((t) => PRACTICE.includes(t.id));
  if (!tool || ((ready && !failed) && !tools.some((t) => t.id === id))) {
    return (
      <Sheet><Card><Empty picture="bulb" title={tool ? 'Not for your subjects' : 'This tool is no longer here'} text="All your tools are on one page.">
        <Link href="/ai-tools" className={buttonClass()}>All AI tools</Link>
      </Empty></Card></Sheet>
    );
  }
  return (
    <Sheet title={PRACTICE.includes(tool.id) ? 'Practice Arena' : tool.name} note={tool.text} back={['/ai-tools', 'AI tools']}>
      <ToolMaker
        key={tool.id} tool={tool} send="/api/student/ai/tool" all="/ai-tools" fixed={fixed ?? ''}
        advice="Made with AI. If something looks wrong, check your book or ask your teacher."
        top={PRACTICE.includes(tool.id) && both.length > 1 && (
          <Segment label="Kind of practice" options={[{ value: PRACTICE[0], label: 'Practice' }, { value: PRACTICE[1], label: 'Mock test' }]} value={tool.id}
            onChange={(to) => go(`/student/tools/${to}`, { replace: true })} />
        )}
        next={vidya ? (f) => <Link className={buttonClass('plain', true)} href={ask(f)}><Sparkles aria-hidden="true" />Ask Vidya</Link> : undefined}
      />
    </Sheet>
  );
}
