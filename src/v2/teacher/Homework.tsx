import { Trash2 } from 'lucide-react';
import { Link, useLocation } from 'wouter';
import { useSave } from '../data/save';
import { Sheet } from '../frame/Frame';
import { Avatar, Boxes, Button, buttonClass, Card, Chip, Head, Row, Stats } from '../kit/basics';
import { DataTable, type Column } from '../kit/DataTable';
import { SearchBox, Segment } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { dayWords, dueLabel } from '../lib/dates';
import { plural, typedWords } from '../lib/text';
import { FileRow, OpenFile } from '../shared/FileRow';
import { homeworkFiles } from '../shared/lesson';
import { useTyped } from '../shared/address';
import { NoClass } from './Classes';
import { ClassPick, useFilters } from './ClassPick';
import { HAND_INS, HOMEWORK, useClasses, useHomework } from './data';
import { handIns, isFor, isLate, type Work } from './homework-rules';
import { longName, type ClassRow, type Pupil } from './rules';
import { Person } from './Person';
import { WorkRow } from './WorkRow';
import '../shared/office.css';

const LIST = '/teacher/homework';
type Back = ReturnType<typeof handIns>[number];

/** What students handed in. `withWork`: of different homework, so it is named. */
function HandedIn({ rows, withWork, empty }: { rows: Back[]; withWork?: boolean; empty: React.ReactNode }) {
  const work: Column<Back> = { key: 'work', head: 'Homework', sort: (h) => h.work.title,
    cell: (h) => <Link href={`${LIST}?id=${h.work._id}`} className="link">{h.work.title}</Link> };
  return (
    <DataTable<Back>
      label="Handed in" rows={rows} rowKey={(h) => h._id} empty={empty}
      columns={[
        { key: 'name', head: 'Student', sort: (h) => h.pupil.fullName, cell: (h) => <Person of={h.pupil} /> },
        ...(withWork ? [work] : []),
        { key: 'day', head: 'Handed in', sort: (h) => h.submittedAt, cell: (h) => <span
          className="two">{dayWords(h.submittedAt)}{isLate(h, h.work) && <Chip tone="warn">Late</Chip>}</span> },
        { key: 'note', head: 'Note', wideOnly: true, cell: (h) => h.description || '–' },
        { key: 'open', head: 'File', cell: (h) => <OpenFile url={h.submissionLink} title={`the work of ${h.pupil.fullName}`} /> },
      ]}
    />
  );
}

/** One homework. `cls`: only this section, when it went to several. */
function One({ work: w, classes, cls, pick }: { work: Work; classes: ClassRow[]; cls: string; pick: (id: string) => void }) {
  const [, go] = useLocation(), gone = useSave<string>('DELETE', (id) => `${HOMEWORK}/${id}`, [HAND_INS]);
  const sections = classes.filter((c) => isFor(w, c)), here = (p: Pupil) => !cls || p.assignedClass?._id === cls;
  const back = handIns([w]).filter((h) => here(h.pupil)), missing = w.missing.filter(here), files = homeworkFiles(w);
  return (
    <Sheet
      title={w.title} back={[LIST, 'Homework']} note={[w.subject?.name, w.classNumber ? `Class ${w.classNumber}` : 'All classes',
        w.topic].filter(Boolean).join(', ')}
      actions={w.mine && <Sure
        trigger={<Button look="plain" icon={Trash2}>Delete</Button>} title={`Delete ${w.title}?`} yes="Delete" busy={gone.busy}
        note="Your students no longer see it, and what they handed in is no longer listed here."
        run={(done) => gone.run(w._id, 'The homework is deleted', () => { done(); go(LIST); })}
      />}
    >
      <Stats items={[
        { value: `${back.length} of ${back.length + missing.length}`, title: 'Handed in', note: `${back.filter((h) => isLate(h, w)).length} came late`,
          picture: 'notebook' },
        { value: w.deadline ? dayWords(w.deadline) : 'None', title: 'Last day',
          note: !w.open ? 'It is over' : w.deadline ? dueLabel(w.deadline).text : 'Always open',
          picture: 'calendar' },
      ]} />
      <Card>
        <Head title="What to do" note={w.mine ? 'Given by you.' : 'Given by somebody else.'} />
        {w.description && <p className="task-text">{w.description}</p>}
        <Boxes>{files.map((url, i) => <FileRow key={url} url={url} title={files.length > 1 ? `File ${i + 1}` : 'Homework file'} />)}</Boxes>
      </Card>
      {sections.length > 1 && (
        <Card><div className="form-line"><ClassPick classes={sections} value={sections.find((c) => c._id === cls)} onChange={pick} /></div></Card>
      )}
      <Card>
        <Head title="Handed in" note={plural(back.length, 'student')} />
        <HandedIn rows={back} empty={<Empty picture="notebook" title="Nothing came back yet" text="What a student hands in shows here at once." />} />
      </Card>
      {missing.length > 0 && (
        <Card>
          <Head title={w.open ? 'Not handed in yet' : 'Missing'} note={plural(missing.length, 'student')} />
          <Boxes>{missing.map((p) => (
            <Row key={p._id} href={`/teacher/students/${p._id}`} lead={<Avatar name={p.fullName} />} title={p.fullName}
              note={longName(p.assignedClass ?? {})} />
          ))}</Boxes>
        </Card>
      )}
    </Sheet>
  );
}

const SHOW = ['open', 'over', 'back'] as const;
export default function Homework() {
  const { classes } = useClasses(), { q, set, cls } = useFilters(classes), { work, failed, retry } = useHomework(), id = q.get('id'),
    [typed, setTyped] = useTyped();
  const show = SHOW.find((s) => s === q.get('show')) ?? 'open';
  if (classes && !classes.length) return <Sheet><NoClass /></Sheet>;
  if (!work || !classes) return <Sheet><Card>{failed ? <Failed what="The homework" onRetry={retry} />
    : <Loading rows={5} label="Loading the homework" />}</Card></Sheet>;
  const one = work.find((w) => w._id === id);
  if (one) return <One key={one._id} work={one} classes={classes} cls={cls?._id ?? ''} pick={(c) => set('class', c)} />;

  const inClass = (p: Pupil) => !cls || p.assignedClass?._id === cls._id, here = work.filter((w) => !cls || isFor(w, cls)), words = typedWords(typed);
  const fits = (...texts: (string | undefined)[]) => words.every((x) => texts.join(' ').toLowerCase().includes(x));
  const back = handIns(here).filter((h) => inClass(h.pupil)), open = here.filter((w) => w.open), over = here.filter((w) => !w.open);
  const list = (show === 'over' ? over : open).filter((w) => fits(w.title, w.subject?.name, w.topic));
  return (
    <Sheet note="What you gave, and what came back." actions={<Link href={`${LIST}/new${cls ? `?class=${cls.classNumber}` : ''}`}
      className={buttonClass()}>Give homework</Link>}>
      {id && <Card role="alert"><h2>This homework is not there any more</h2><p
        className="soft">It was deleted. This is all the homework of your subjects.</p></Card>}
      <Card>
        <div className="find-line">
          <SearchBox label={show === 'back' ? 'Student or homework' : 'Title or chapter'} value={typed} onChange={setTyped} />
          <ClassPick hideLabel classes={classes} value={cls} onChange={(v) => set('class', v)} />
          <Segment label="What to show" value={show} onChange={(v) => set('show', v === 'open' ? '' : v)} options={[
            { value: 'open', label: `Open (${open.length})` }, { value: 'over', label: `Over (${over.length})` },
              { value: 'back', label: `Handed in (${back.length})` },
          ]} />
        </div>
        {show === 'back' ? (
          <HandedIn withWork rows={back.filter((h) => fits(h.pupil.fullName, h.work.title))} empty={(
            <Empty picture="notebook" title={typed ? 'Nothing fits' : 'Nothing came back yet'}
              text={typed ? 'Try another name.' : 'What a student hands in shows here at once.'} />
          )} />
        ) : list.length ? (
          <Boxes first={12}>{list.map((w) => <WorkRow key={w._id} work={w} cls={cls?._id} />)}</Boxes>
        ) : <Empty
          picture="notebook" title={typed ? 'Nothing fits' : show === 'over' ? 'No homework is over' : 'No open homework'}
          text={typed ? 'Try another word.' : 'What you give shows here with its last day.'}
        />}
      </Card>
    </Sheet>
  );
}
