import { useMemo } from 'react';
import { Link } from 'wouter';
import { useUser } from '../data/session';
import { open } from '../frame/access';
import { Sheet } from '../frame/Frame';
import { Boxes, buttonClass, Card, Chip, Head, Row, Stats } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectIcon } from '../kit/Thing';
import { plural } from '../lib/text';
import { useFullResults, useSubjects } from './data';
import { chapters, type Level } from './progress-rules';

const LEVEL: Record<Level, { text: string; tone: 'ok' | 'warn' | 'bad' | 'info' }> = {
  strong: { text: 'Strong', tone: 'ok' }, again: { text: 'Read again', tone: 'warn' }, help: { text: 'Needs help', tone: 'bad' }, few: { text: 'Too few questions', tone: 'info' },
};

/** What a student knows, chapter by chapter, from the questions of all exams. */
export default function Progress() {
  const results = useFullResults(), { subjects, ready, failed, retry } = useSubjects(), user = useUser(), learn = open({ feature: 'Learning Paths' }, user);
  const list = useMemo(() => chapters(results.data ?? [], subjects), [results.data, subjects]), all = list.flatMap((s) => s.list), n = (...l: Level[]) => String(all.filter((c) => l.includes(c.level)).length);
  const note = 'From your answers in exams. Time spent and videos watched do not count here.';
  if (!results.data || !ready) return <Sheet note={note}><Card>{results.isError || failed ? <Failed what="Your progress" onRetry={() => { void results.refetch(); retry(); }} /> : <Loading rows={5} label="Loading your progress" />}</Card></Sheet>;
  return (
    <Sheet note={note}>
      {!all.length ? <Card><Empty picture="chart" title="Nothing to show yet" text="After your first exam you see here which chapters you know well.">{open({ feature: 'Exams' }, user) && <Link href="/student-exams" className={buttonClass()}>See my exams</Link>}</Empty></Card> : (
        <>
          <Stats items={[
            { value: n('strong'), title: 'Strong chapters', note: '70% right or more', picture: 'trophy' }, { value: n('again', 'help'), title: 'To read again', note: 'Less than 70% right', picture: 'learn' },
            { value: n('few'), title: 'Not known yet', note: 'Fewer than 3 questions', picture: 'clock' },
          ]} />
          {list.map((s) => (
            <Card key={s.name}>
              <Head title={s.name}>{learn && s.id && <Link href={`/subject/${s.id}`} className="link">Open the subject</Link>}</Head>
              <Boxes>{s.list.map((c) => (
                <Row key={c.name} lead={<SubjectIcon name={s.name} />} title={c.name} note={`${c.right} of ${plural(c.all, 'question')} right`} href={learn && s.id ? `/subject/${s.id}?focus=${encodeURIComponent(c.name)}` : undefined}><Chip tone={LEVEL[c.level].tone}>{LEVEL[c.level].text}</Chip></Row>
              ))}</Boxes>
            </Card>
          ))}
        </>
      )}
    </Sheet>
  );
}
