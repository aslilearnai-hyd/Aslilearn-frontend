import { ChevronRight } from 'lucide-react';
import { Link, useSearch } from 'wouter';
import { Sheet } from '../frame/Frame';
import { useReach } from '../frame/reach';
import { Card, Tiles } from '../kit/basics';
import { Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { useSubjects } from './data';
import { toolsFor } from './tool-list';

export default function Tools() {
  const { data, isError, refetch } = useSubjects(), search = useSearch(), reach = useReach();
  return (
    <Sheet note="Choose a chapter, and the plan, the worksheet or the paper is there.">
      {!data ? <Card>{isError ? <Failed what="Your tools" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading your tools" />}</Card> : (
        <Tiles list className="doors">
          {toolsFor(data.map((s) => s.name)).map((t) => (
            <Link key={t.id} href={`/teacher/tools/${t.id}${search && `?${search}`}`} className="card door">
              <Thing name={t.picture} /><span><h2>{t.name}</h2><p className="soft">{t.text}</p></span><ChevronRight className="row-arrow" aria-hidden="true" />
            </Link>
          ))}
          {reach('/teacher/check-work') && (
            <Link href="/teacher/check-work" className="card door">
              <Thing name="chat" /><span><h2>Check written work</h2><p className="soft">Paste an answer,
                get a suggested mark</p></span><ChevronRight className="row-arrow" aria-hidden="true" />
            </Link>
          )}
        </Tiles>
      )}
    </Sheet>
  );
}
