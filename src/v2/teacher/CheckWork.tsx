import { useEffect, useRef, useState } from 'react';
import { Copy, Sparkles } from 'lucide-react';
import { stripMarkdownSyntax } from '@/lib/strip-markdown-syntax';
import { Sheet } from '../frame/Frame';
import { useSend, type ApiError } from '../data/api';
import { isUnclear } from '../data/trouble';
import { Button, Card, Head } from '../kit/basics';
import { TextArea } from '../kit/Field';
import { copyText } from '../shared/copy';
import { Reply } from '../shared/Reply';
import '../shared/office.css';
import '../shared/tool-maker.css';

type Work = { studentWork: string; rubric: string };

/** Typed work only: the server cannot really read a PDF or a photo here. Nothing is saved. */
export default function CheckWork() {
  const check = useSend<Work, { grading: string }>('POST', '/api/teacher/grade-work');
  const [work, setWork] = useState(''), [rubric, setRubric] = useState(''), [problem, setProblem] = useState('');
  const result = useRef<HTMLDivElement>(null), said = check.data?.grading;
  useEffect(() => { if (said) result.current?.focus(); }, [said]);
  const go = () => {
    if (!work.trim()) return setProblem("Write or paste the student's work.");
    check.mutate({ studentWork: work.trim(), rubric: rubric.trim() });
  };
  return (
    <Sheet back={['/teacher/tools', 'AI tools']} note="Paste an essay or an answer. The AI suggests a mark and what to say.">
      <Card>
        <div className="long-form">
          <TextArea label="The student's work" rows={9} value={work} error={problem} onChange={(e) => { setWork(e.target.value); setProblem(''); }} />
          <TextArea label="What you mark for" rows={4} value={rubric} help="Not needed. For example: ideas 10 marks, language 5 marks, spelling 5 marks."
            onChange={(e) => setRubric(e.target.value)} />
          <div className="maker-go">
            <Button icon={Sparkles} busy={check.isPending} onClick={go}>Check the work</Button>
            <p className="soft">Leave out the name of the student. Nothing is saved here.</p>
          </div>
          {check.error && <p role="alert" className="field-error">
            {isUnclear(check.error) ? 'No answer came in time. Your text is still here. A new try asks the AI again.' : (check.error as ApiError).status < 500
              ? check.error.message
              : 'The work was not checked. Your text is still here: try again.'}
          </p>}
        </div>
      </Card>
      {said && (
        <div ref={result} tabIndex={-1} className="made" aria-label="Suggested mark" role="region">
          <Card>
            <Head title="Suggested mark"><Button look="plain" small icon={Copy} onClick={() => void copyText(stripMarkdownSyntax(said))}>Copy</Button></Head>
            <Reply text={said} />
            <p className="soft made-note">Written by AI. Read it before you use it: the mark is yours to give.</p>
          </Card>
        </div>
      )}
    </Sheet>
  );
}
