import { ChevronRight } from 'lucide-react';
import { Link } from 'wouter';
import { isAiToolVisibleForSubjects } from '@/lib/ai-tool-subject-rules';
import { Sheet } from '../frame/Frame';
import { Card, Tiles } from '../kit/basics';
import { Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { VidyaOrb } from '../kit/VidyaOrb';
import { useSubjects } from './data';
import { TOOLS, type Tool } from '../shared/student-tools';

/** The tools for the subjects of this student. */
export function useTools(): { tools: Tool[]; ready: boolean; failed: boolean; retry: () => void } {
  const { subjects, ...rest } = useSubjects(), names = subjects.map((s) => s.name);
  return { ...rest, tools: TOOLS.filter((t) => isAiToolVisibleForSubjects(t.id, names)) };
}

export default function AiTools() {
  const { tools, ready, failed, retry } = useTools();
  return (
    <Sheet note="Choose a chapter and get something to learn with.">
      {failed ? <Card><Failed what="Your tools" onRetry={retry} /></Card> : !ready ? <Card><Loading rows={6} label="Loading your tools" /></Card> : (
        <Tiles list className="doors">
          {tools.map((t) => (
            <Link key={t.id} href={`/student/tools/${t.id}`} className="card door"><Thing name={t.picture} /><span><h2>{t.name}</h2><p className="soft">{t.text}</p>{t.old && <small className="soft">Before: {t.old}</small>}</span><ChevronRight className="row-arrow" aria-hidden="true" /></Link>
          ))}
          <Link href="/ai-tutor" className="card door"><VidyaOrb /><span><h2>Vidya AI</h2><p className="soft">Ask Vidya anything about your lessons, also with a photo</p><small className="soft">Before: Doubt Solver</small></span><ChevronRight className="row-arrow" aria-hidden="true" /></Link>
        </Tiles>
      )}
    </Sheet>
  );
}
