import { useLayoutEffect, useState, type ReactNode } from 'react';
import { Download, Plus, Trash2 } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Avatar, Button, Card, Chip, Head, Meter, Row, Stats, Tiles } from '../kit/basics';
import { DataTable, type Column } from '../kit/DataTable';
import { DateField } from '../kit/DateField';
import { EventCalendar } from '../kit/EventCalendar';
import { SearchBox, Segment, TextField } from '../kit/Field';
import { Messages } from '../kit/Messages';
import { Window } from '../kit/Overlay';
import { Reminders } from '../kit/Reminders';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectTile } from '../kit/SubjectTile';
import { Thing } from '../kit/Thing';
import { VidyaOrb } from '../kit/VidyaOrb';
import { Upload, type UploadItem } from '../kit/Upload';
import { dayKey } from '../lib/dates';
import mark from '../assets/logo-mark.webp';
import { chapters, classes, events, reminders, stats, students, type Student } from './samples';
import './lab.css';

const Feature = ({ title, why, children }: { title: string; why: string; children: ReactNode }) => (
  <section className="lab-feature"><h2>{title}</h2><Card><p className="soft lab-why">{why}</p>{children}</Card></section>
);

const PORTALS = [
  { value: 'student', label: 'Student' }, { value: 'teacher', label: 'Teacher' }, { value: 'admin', label: 'School admin' }, { value: 'super-admin', label: 'Platform' },
  { value: 'own-student', label: 'Own student' }, { value: 'own-teacher', label: 'Own teacher' },
];
const SUBJECTS = ['Mathematics', 'Science', 'Physics', 'Chemistry', 'Biology', 'Social Science', 'English', 'Hindi', 'Computer Science', 'Art'];

const columns: Column<Student>[] = [
  { key: 'name', head: 'Student', sort: (s) => s.name, cell: (s) => <div className="person"><Avatar name={s.name} /><span><b>{s.name}</b><small>{s.email}</small></span></div> },
  { key: 'class', head: 'Class', sort: (s) => s.className, cell: (s) => s.className },
  { key: 'done', head: 'Work done', sort: (s) => s.done, cell: (s) => <><b>{s.done}%</b><Meter value={s.done} label={`Work done by ${s.name}`} tone={s.done < 40 ? 'bad' : 'ok'} /></> },
  { key: 'score', head: 'Average score', sort: (s) => s.score, cell: (s) => (s.score === null ? <span className="soft">No exam yet</span> : `${s.score}%`) },
  { key: 'seen', head: 'Last seen', cell: (s) => s.seen },
  { key: 'do', head: '', cell: (s) => <Button look="plain" small aria-label={`Open ${s.name}`}>Open</Button> },
];

export function KitPage() {
  const [portal, setPortal] = useState('student');
  useLayoutEffect(() => { document.documentElement.dataset.portal = portal; }, [portal]);
  const [chapter, setChapter] = useState('');
  const [cls, setCls] = useState('8A');
  const [due, setDue] = useState(dayKey(new Date()));
  const [born, setBorn] = useState('');
  const [tab, setTab] = useState<'homework' | 'exams' | 'offline'>('homework');
  const [text, setText] = useState('');
  const [edit, setEdit] = useState(false);
  const [files, setFiles] = useState<UploadItem[]>([
    { id: 'a', name: 'Science 8 Part 2.pdf', bytes: 8_400_000, percent: 62 }, { id: 'b', name: 'my-answer.pdf', bytes: 240_000, percent: 100 },
  ]);
  const [wrong, setWrong] = useState('');
  const found = students.filter((s) => `${s.name} ${s.email}`.toLowerCase().includes(text.trim().toLowerCase()));

  return (
    <div className="lab">
      <header className="lab-hero on-dark">
        <div className="lab-bar"><img src={mark} alt="AsliLearn.ai" /><Reminders items={reminders} /></div>
        <div className="lab-title"><h1>Design kit</h1><p>Every portal is built from these parts. One way to do one thing.</p></div>
        <Segment label="Colours of" value={portal} onChange={setPortal} options={PORTALS} />
      </header>
      <main>
        <section className="lab-feature">
          <h2>Colours and text</h2>
          <Card>
            <ul className="lab-colours">{([['main', 'Main action'], ['dark', 'Menu, banner'], ['soft', 'Chosen'], ['ok', 'Done, going well'], ['warn', 'Soon'], ['bad', 'Late, needs help'], ['ink', 'Text'], ['page', 'Page']] as const).map(([c, t]) => <li key={c}><i style={{ background: `var(--${c})` }} /><b>{t}</b></li>)}</ul>
            <div className="lab-type"><h1>Good morning, Aarav</h1><h2>Force and pressure worksheet</h2><h3>Due this week</h3><p>You can walk because friction stops your shoe from slipping.</p><p className="soft">Homework, set by Ms Rao</p></div>
          </Card>
        </section>

        <section className="lab-feature">
          <h2>Buttons</h2>
          <Card className="lab-buttons">
            <Button>Open homework</Button><Button look="plain" icon={Download}>Download PDF</Button>
            <Button look="danger" icon={Trash2}>Remove student</Button><Button look="quiet">See all</Button><Button busy>Saving</Button><Button disabled>Not yet</Button>
            <Button look="plain" onClick={() => toast({ title: 'Homework sent', description: '12 students in 8A can see it now.' })}>Show a message</Button>
          </Card>
        </section>

        <Feature title="Dropdown" why="Works for 3 choices and for 300. You type to search, arrow keys work, and on a phone it opens as a sheet under your thumb.">
          <div className="lab-fields"><Select label="Chapter" options={chapters} value={chapter} onChange={setChapter} placeholder="Choose a chapter" /><Select label="Class" options={classes} value={cls} onChange={setCls} /></div>
        </Feature>

        <Feature title="Date" why="Today, tomorrow and next Monday are one tap. Any other day is two. Birthdays get month and year lists.">
          <div className="lab-fields"><DateField label="Last day to hand in" value={due} onChange={setDue} min={new Date()} /><DateField label="Date of birth" value={born} onChange={setBorn} max={new Date()} years={{ from: 1960, to: new Date().getFullYear() }} /></div>
        </Feature>

        <Feature title="Calendar" why="You see the whole month and what happens on one day. On a phone it opens as one week, so days are big enough to tap.">
          <EventCalendar events={events} big />
        </Feature>

        <Feature title="Reminders" why="Most urgent first, new ones with a dot, one tap opens the work. The bell is on every page, try it at the top too.">
          <div className="lab-bell"><Reminders items={reminders} /><p className="soft">Tap the bell</p></div>
        </Feature>

        <Feature title="Table and filter" why="Sort by tapping a heading. Long names wrap. On a phone every row turns into a card, nothing is cut off.">
          <div className="lab-filter"><SearchBox value={text} onChange={setText} label="Search students" /><Button icon={Plus}>Add student</Button></div>
            <DataTable label="Students" columns={columns} rows={found} rowKey={(s) => s.id} step={6} empty={<Empty picture="paper" title="No student found" text={`Nobody matches “${text}”. Check the spelling or clear the search.`}><Button look="plain" onClick={() => setText('')}>Clear search</Button></Empty>} />
        </Feature>

        <Feature title="Tabs" why="All choices stay visible. On a phone they slide sideways instead of breaking into two lines.">
          <Segment label="Kind of work" value={tab} onChange={setTab} options={[{ value: 'homework', label: 'Homework' }, { value: 'exams', label: 'Exams' }, { value: 'offline', label: 'Offline results' }]} />
        </Feature>

        <Feature title="Numbers" why="Four tiles in one line, two by two on a phone.">
          <Stats items={stats} />
        </Feature>

        <Feature title="Work and tasks" why="Same row for homework, practice, exams and things to approve. The coloured word says what is urgent.">
          <ul><Row lead={<Thing name="notebook" tone="bad" />} title="Force and pressure worksheet" note="Homework, set by Ms Rao"><Chip tone="bad">Overdue</Chip><Button look="plain" small>Open</Button></Row><Row lead={<Thing name="practice" tone="warn" />} title="Friction: what it is and what affects it" note="Practice, 7 questions"><Chip tone="warn">Due tomorrow</Chip><Button look="plain" small>Open</Button></Row></ul>
        </Feature>

        <Feature title="Forms in a window" why="Long forms open at the side, so you still see the list. The save button is always in view.">
          <Window side open={edit} onOpenChange={setEdit} title="Edit student" note="Aarav Sharma, Class 8A" trigger={<Button>Open at the side</Button>}
            footer={<><Button look="plain" onClick={() => setEdit(false)}>Cancel</Button><Button onClick={() => { setEdit(false); toast({ title: 'Student saved' }); }}>Save changes</Button></>}>
            <div className="lab-form"><TextField label="Full name" defaultValue="Aarav Sharma" /><TextField label="Email" type="email" defaultValue="aarav@green" error="This email is not complete. Example: name@school.in" /><Select label="Class" options={classes} value={cls} onChange={setCls} /><DateField label="Date of birth" value={born} onChange={setBorn} max={new Date()} years={{ from: 2005, to: 2022 }} /><TextField label="Parent phone" type="tel" help="10 digits" /></div>
          </Window>
        </Feature>

        <Feature title="Upload" why="Drop or tap. It says at once why a file is refused, and shows how far each one is.">
          <Upload label="Add your answer" accept={['.pdf', '.docx', '.jpg']} words="photo, PDF or Word" maxMb={20} multiple items={files} error={wrong} onError={setWrong} onRemove={(id) => setFiles(files.filter((f) => f.id !== id))}
            onAdd={(list) => { setWrong(''); setFiles([...files, ...list.map((f) => ({ id: `${f.name}${Date.now()}`, name: f.name, bytes: f.size, percent: 100 }))]); }} />
        </Feature>

        <section className="lab-feature">
          <h2>Subjects and Vidya</h2>
          <Tiles slide className="subjects">{SUBJECTS.map((n, i) => <SubjectTile key={n} name={n} lessons={12 + i} percent={i % 3 ? 40 + i * 5 : undefined} href="#" />)}</Tiles>
          <Card className="lab-orb"><VidyaOrb /></Card>
        </section>

        <section className="lab-feature">
          <h2>Empty, loading and not loaded</h2>
          <div className="lab-others lab-three">
            <Card><Empty picture="trophy" title="All work is done" text="New homework shows here. Until then, try today’s quiz."><Button>Start the quiz</Button></Empty></Card>
            <Card><Head title="Due this week" /><Loading label="Loading your work" /></Card>
            <Card><Failed what="Your homework" onRetry={() => toast({ title: 'Trying again' })} /></Card>
          </div>
        </section>
      </main>
      <Messages />
    </div>
  );
}
