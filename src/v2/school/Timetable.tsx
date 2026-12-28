import { useEffect, useRef } from 'react';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Boxes, Card, Chip, Head, Row } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { dayWords } from '../lib/dates';
import { useAddress } from '../shared/address';
import { longName } from '../shared/people';
import { TimetableKeep } from '../shared/TimetableKeep';
import type { Photo } from '../shared/TimetablePhoto';
import { ClassSelect } from './ClassSelect';
import { useClasses } from './data';
import { isFinished } from './rules';
import '../shared/office.css';

const PHOTO = '/api/timetable/photo', ALL = `${PHOTO}s`;

/** One picture of the timetable for each class. The students of the class see it. */
export default function Timetable() {
  const c = useClasses(), all = useData<NonNullable<Photo>[]>(ALL), { q, set } = useAddress(), asked = q.get('class'), top = useRef<HTMLDivElement>(null),
    first = useRef(asked),
    classes = c.classes?.filter((x) => !isFinished(x));
  useEffect(() => { // chosen in the list below: its picture stands above
    if (first.current === asked) return;
    first.current = asked; window.scrollTo({ top: 0 }); top.current?.querySelector('button')?.focus({ preventScroll: true });
  }, [asked]);
  if (!classes || !all.data) {
    return <Sheet><Card>{c.failed || all.isError ? <Failed what="The timetables" onRetry={() => { c.retry(); void all.refetch(); }} />
      : <Loading rows={5} label="Loading the timetables" />}</Card></Sheet>;
  }
  if (!classes.length) {
    return <Sheet><Card><Empty picture="calendar" title="No classes yet"
      text="Add your classes first. Then each one gets its timetable here." /></Card></Sheet>;
  }
  const of = new Map(all.data.map((p) => [p.classId, p])), cls = classes.find((x) => x.id === asked) ?? classes[0],
    without = classes.filter((x) => !of.has(x.id)).length;
  return (
    <Sheet note="One picture for each class. Its students see it in their timetable.">
      <Card className="filters"><div ref={top}><ClassSelect classes={classes} value={cls.id} onChange={(id) => set('class', id)} /></div></Card>
      <TimetableKeep key={cls.id} photo={of.get(cls.id) ?? null}
        to={{ path: PHOTO, field: 'image', more: { classId: cls.id } }}
        gone={`${PHOTO}?classId=${cls.id}`}
        refresh={ALL} title={`Timetable of ${longName(cls)}`} note="Seen by the class" first={`A picture for ${longName(cls)}`}
        why="A photo of the printed sheet is enough. It must be easy to read." />
      <Card>
        <Head title="All classes" note={without ? `${without} still without a picture.` : 'Every class has its picture.'} />
        <Boxes>{classes.map((x) => { const p = of.get(x.id); return (
          <Row key={x.id} href={`/admin/timetable?class=${x.id}`} lead={<Thing name="calendar" tone={p ? 'ok' : 'warn'} />} title={longName(x)}
            note={p && `Put up ${dayWords(p.updatedAt)}`}><Chip tone={p ? 'ok' : 'warn'}>{p ? 'Ready' : 'No picture'}</Chip></Row>); })}</Boxes>
      </Card>
    </Sheet>
  );
}
