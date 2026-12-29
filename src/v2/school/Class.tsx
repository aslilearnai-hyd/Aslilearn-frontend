import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Link, useLocation, useParams } from 'wouter';
import { api } from '../data/api';
import { useSave } from '../data/save';
import { Sheet } from '../frame/Frame';
import { Avatar, Boxes, Button, buttonClass, Card, Chip, Head, Row } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { SubjectIcon } from '../kit/Thing';
import { plural } from '../lib/text';
import { isActive, longName } from '../shared/people';
import { ClassWindow, TOUCHED } from './ClassWindow';
import { CLASSES, useClasses, usePupils, useSubjects, useTeachers } from './data';
import { DoMany } from './DoMany';
import { byClass, isFinished, type ClassRow, type Pupil, type Teacher } from './rules';
import { moveTo } from './student-work';
import { asChoices } from './TeacherWindows';
import { foreignOf, heldOf, keepCopies, namesOf, shownOf, teachersBeside, teachersIn, teachersOf, type Subject } from './subject-rules';
import '../shared/office.css';

type Part = { name: string; run: () => Promise<unknown> };
/** First the class, then each student: a student has an own list of subjects, which the server fills only when the student is put in a class. */
function ChooseSubjects({ cls, pupils, subjects, close }: { cls: ClassRow; pupils: Pupil[]; subjects: Subject[]; close: () => void }) {
  const held = cls.assignedSubjects.map((s) => s._id), [on, setOn] = useState(() => heldOf(held, subjects)), other = foreignOf(held, subjects),
    ids = keepCopies(held, subjects, on, cls.classNumber);
  const behind = pupils.filter((p) => { const own = p.assignedSubjects ?? []; return own.length !== ids.length || own.some((id) => !ids.includes(id)); });
  const parts: Part[] = [{ name: longName(cls), run: () => api(`${CLASSES}/by-id/${cls.id}/assign-subjects`, { method: 'POST', body: { subjectIds: ids } }) },
    ...behind.map((p) => ({ name: p.fullName, run: () => moveTo(p._id, cls.id) }))];
  return (
    <DoMany<Part> strict side title={`Subjects of ${longName(cls)}`}
      note="The class and its students get exactly these. AsliLearn can give every class of a number more by itself."
      yes="Save" items={parts} name={(p) => p.name} work={(p) => p.run()} refresh={TOUCHED} said={() => 'The subjects are saved'} close={close}>
      <div className="part">
        <Choices many label="Subjects" value={on} onChange={setOn} options={asChoices(subjects)}
          help="AsliLearn makes the subjects. Write to them when one is missing." />
        {other.length > 0 && <p className="soft">The class keeps {namesOf(cls.assignedSubjects.filter((s) => other.includes(s._id)), subjects).join(', ')},
          which only AsliLearn can change.</p>}
      </div>
    </DoMany>
  );
}

/** Only an empty class: the server leaves its students and teachers pointing at a class that is gone. */
function DeleteClass({ cls, count, held, removed }: { cls: ClassRow; count: number; held: Teacher[]; removed: number }) {
  const [, go] = useLocation(), gone = useSave<void>('DELETE', `${CLASSES}/${cls.id}`, TOUCHED), name = longName(cls);
  return (
    <Card>
      <Head title="Delete the class" note={count || held.length ? 'Only an empty class can be deleted.' : 'The class is empty.'} />
      {count > 0 && <p>First move its {plural(count, 'student')} to another class.</p>}
      {held.length > 0 && <p>{count > 0 ? 'Then' : 'First'} take the class
        from {held.map((t, i) => <span key={t._id}>{i > 0 && ', '}<Link href={`/admin/teachers/${t._id}`} className="link">{t.fullName}</Link></span>)}.</p>}
      {!count && !held.length && <Sure trigger={<Button look="plain" icon={Trash2}>Delete {name}</Button>} title={`Delete ${name}?`} yes="Delete"
        busy={gone.busy}
        note={`Its subjects and its timetable photo go too.${removed ? ` ${plural(removed,
          'removed student')} had this class. If AsliLearn brings them back, they need a new class.` : ''}`}
        run={(done) => gone.run(undefined, `${name} is deleted`, () => { done(); go(BACK[0], { replace: true }); })} />}
    </Card>
  );
}

const BACK: [string, string] = ['/admin/classes', 'Classes'];
export default function Class() {
  const { id = '' } = useParams<{ id: string }>(), c = useClasses(), p = usePupils(), t = useTeachers(), s = useSubjects(),
    [open, setOpen] = useState<'class' | 'subjects'>();
  const cls = c.classes?.find((x) => x.id === id);
  if (!cls || !p.pupils || !t.teachers || !s.subjects) {
    const failed = [c, p, t, s].some((x) => x.failed), retry = () => [c, p, t, s].forEach((x) => x.retry());
    return (
      <Sheet title="Class" back={BACK}><Card>
        {failed ? <Failed what="The class" onRetry={retry} /> : c.classes && !cls
          ? <Empty picture="home" title="This class is not here" text="It may have been deleted." /> : <Loading rows={6} label="Loading the class" />}
      </Card></Sheet>
    );
  }
  const { subjects } = s, { teachers } = t, own = byClass(p.pupils, c.classes!).of.get(id)!, beside = teachersBeside(cls, teachers),
    mine = shownOf(cls.assignedSubjects, subjects),
    close = () => setOpen(undefined);
  return (
    <Sheet title={longName(cls)} note={plural(own.length, 'student')} back={BACK}
      actions={!isFinished(cls) && <Button look="plain" icon={Pencil} onClick={() => setOpen('class')}>Change the class</Button>}>
      {!isFinished(cls) && <Card>
        <Head title="Subjects and teachers" note="A teacher gets a class on the page of the teacher."><Button look="plain"
          onClick={() => setOpen('subjects')}>Choose the subjects</Button></Head>
        {mine.length ? <Boxes>{mine.map((x) => {
          const who = teachersIn(cls, x._id, subjects, teachers);
          return <Row key={x._id} lead={<SubjectIcon name={x.title} />} title={x.title}
            note={who.length ? who.map((y, i) => <span key={y._id}>{i > 0 && ', '}<Link href={`/admin/teachers/${y._id}`}
              className="link">{y.fullName}</Link>{!isActive(y) && ' (switched off)'}</span>) : undefined}>
            {!who.length && <Chip tone="warn">No teacher</Chip>}</Row>;
        })}</Boxes> : <Empty picture="books" title="No subjects yet" text="Choose them, then give each one a teacher." />}
        {beside.length > 0 && <p className="soft points">Also in this class,
          but for no subject: {beside.map((y, i) => <span key={y._id}>{i > 0 && ', '}<Link href={`/admin/teachers/${y._id}`}
            className="link">{y.fullName}</Link></span>)}.</p>}
      </Card>}
      <Card>
        <Head title="Students">{own.length > 0 && <Link href={`/admin/students?class=${id}`}
          className={buttonClass('plain')}>Move or remove students</Link>}</Head>
        {own.length ? <Boxes first={12}>{own.map((x) => <Row key={x._id} href={`/admin/students/${x._id}`} lead={<Avatar name={x.fullName} />}
          title={x.fullName} note={x.email}>{!isActive(x) && <Chip>Switched off</Chip>}</Row>)}</Boxes>
          : <Empty picture="people" title="Nobody is in this class" text="Add students, or move them here from the list of all students."><Link
            href="/admin/students" className={buttonClass('plain')}>All students</Link></Empty>}
      </Card>
      <DeleteClass cls={cls} count={own.length} held={teachersOf(cls, teachers)} removed={p.all!.filter((x) => x.deletedAt && x.assignedClass === id).length} />
      {open === 'class' && <ClassWindow old={cls} teachers={teachers} classes={c.classes!} close={close} />}
      {open === 'subjects' && <ChooseSubjects cls={cls} pupils={own} subjects={subjects} close={close} />}
    </Sheet>
  );
}
