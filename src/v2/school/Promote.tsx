import { useState } from 'react';
import { api } from '../data/api';
import { Boxes, Button, Card, Head, Row } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { Thing } from '../kit/Thing';
import { plural } from '../lib/text';
import { longName } from '../shared/people';
import { OldRecords, TOUCHED } from './ClassWindow';
import { CLASSES } from './data';
import { DoMany } from './DoMany';
import { canMove, promotion, type Step } from './promote-rules';
import { isFinished, type ClassRow, type Pupil, type Teacher } from './rules';
import { byNumber, namesOf, type Subject } from './subject-rules';
import type { useNewYear } from './useNewYear';
import '../shared/office.css';

type Year = ReturnType<typeof useNewYear>;
const upOne = (c: ClassRow) => (Number(c.classNumber) < 12 ? longName({ ...c, classNumber: String(Number(c.classNumber) + 1) }) : 'Finished');
const words = (s: Step) => `${longName(s.from)} to ${longName(s.to)}`;

/** Moves whole classes up by changing their number. The promote route of the server is not used: it moves a student twice and switches accounts on. */
export function Promote({ classes, teachers, of, year, close }: { classes: ClassRow[]; teachers: Teacher[]; of: Map<string, Pupil[]>; year: Year;
  close: () => void }) {
  const can = classes.filter(canMove), [on, setOn] = useState<string[]>([]), goOn = year.rest.length > 0,
    fresh = promotion(classes, on, new Date().getFullYear());
  const steps = goOn ? year.rest : fresh.steps, old = steps.filter((s) => isFinished(s.from)),
    lost = byNumber(steps.flatMap((s) => [s.from.classNumber, s.to.classNumber]), teachers);
  return (
    <DoMany<Step> strict side title="Move classes up for the new school year"
      note={goOn ? 'It stopped on the way. These classes are left; the others have moved and stay where they are.'
      : 'Do this once a year. All students of a class go along, and everything they did is kept.'}
      yes={steps.length ? `Move ${plural(steps.length - old.length, 'class', 'classes')} up` : 'Move up'} items={steps} name={words} ready={!lost.length}
      work={(s) => { if (!goOn && s === steps[0]) year.start(steps); return api(`${CLASSES}/${s.id}`, { method: 'PUT', body: s.to }); }}
      refresh={TOUCHED} said={() => 'The classes are moved up'} close={close}>
      <OldRecords teachers={lost} />
      {goOn ? <ul className="plain-list">{steps.map((s) => <li key={s.id}>{words(s)}</li>)}</ul> : <div className="part">
        <Choices many label="Which classes?" value={on} onChange={setOn}
          options={can.map((c) => ({ value: c.id, title: `${longName(c)} to ${upOne(c)}`, note: plural(of.get(c.id)!.length, 'student') }))} />
        <Button look="quiet" onClick={() => setOn(on.length < can.length ? can.map((c) => c.id) : [])}>{on.length < can.length ? 'Choose all'
          : 'Choose none'}</Button>
      </div>}
      {!goOn && fresh.stay.length > 0 && <div className="part" role="status"><p className="problem">{fresh.stay.map((s) =>
        `${longName(s.cls)} stays, because ${longName(s.above)} is there and does not move.`).join(' ')} Choose the class above too.</p></div>}
      {!goOn && old.length > 0 && <div className="part"><p>{old.map((s) =>
        `${longName(s.from)} from an earlier year is renamed to ${longName(s.to)}.`).join(' ')}</p></div>}
    </DoMany>
  );
}

/** What stands open after classes have moved: those that are left, and what each class keeps from the year before. Stays until it is closed,
  also after a visit to a class. */
export function AfterPromotion({ classes, subjects, year, goOn }: { classes: ClassRow[]; subjects: Subject[]; year: Year; goOn: () => void }) {
  const now = classes.filter((c) => !isFinished(c) && year.moved.some((s) => s.id === c.id));
  return (
    <Card>
      <Head title="New school year: check each class" note="They still have the subjects, the teachers and the timetable photo of last year.">
        <Button look="plain" onClick={year.close}>All is checked</Button></Head>
      {year.rest.length > 0 && <div className="chosen"><p><b>{plural(year.rest.length, 'class', 'classes')} not moved yet.</b> It stopped on the
        way.</p><Button small onClick={goOn}>Go on</Button></div>}
      <Boxes>{now.map((c) => <Row key={c.id} href={`/admin/classes/${c.id}`} lead={<Thing name="home" />} title={longName(c)}
        note={`${plural(namesOf(c.assignedSubjects, subjects).length, 'subject')}, ${plural(c.teachers.length, 'teacher')}`} />)}</Boxes>
    </Card>
  );
}
