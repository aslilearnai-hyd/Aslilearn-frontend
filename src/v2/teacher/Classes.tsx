import { Link } from 'wouter';
import { useUser } from '../data/session';
import { open } from '../frame/access';
import { Sheet } from '../frame/Frame';
import { buttonClass, Card, Chip, Head, Tiles } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { Facts } from '../shared/Facts';
import { useClasses, useHomework, useMe } from './data';
import { isFor } from './homework-rules';
import { isQuiet, longName, roomOf, scheduleOf, taught } from './rules';
import './teacher.css';

export const NoClass = () => (
  <Card><Empty picture="people" title="You have no class yet" text="Your school office puts you in your classes. Then your students show here." /></Card>
);

export default function Classes() {
  const { classes, pupils, failed, noPupils, retry } = useClasses(), { work } = useHomework(), mine = useMe().data?.subjects.map((s) => s._id) ?? [];
  const tools = open({ feature: 'Vidya AI' }, useUser());
  return (
    <Sheet note="Your classes and students of this year.">
      {!classes ? <Card>{failed ? <Failed what="Your classes" onRetry={retry} /> : <Loading rows={4} label="Loading your classes" />}</Card>
        : !classes.length ? <NoClass /> : (
          <Tiles list className="class-cards">{classes.map((c) => {
            const own = pupils?.filter((p) => p.assignedClass?._id === c._id), active = own?.filter((p) => p.isActive !== false) ?? [];
            const tasks = work?.filter((w) => w.open && w.mine && isFor(w, c)).length;
            return (
              <Card key={c._id}>
                <Head title={longName(c)} note={taught(c, mine).join(', ')}>{own && <Chip>{plural(own.length, 'student')}</Chip>}</Head>
                {noPupils && <p className="soft">The students of this class did not load.</p>}
                <Facts items={[
                  ['Lessons', scheduleOf(c) || 'Not in the timetable yet'], ['Room', roomOf(c)],
                  ['Signed in, last 7 days', own && `${active.filter((p) => !isQuiet(p)).length} of ${active.length}`],
                  ['Open homework', tasks === undefined ? null : tasks ? plural(tasks, 'task') : 'None'],
                ]} />
                <div className="card-actions">
                  <Link href={`/teacher/classes/${c._id}`} className={buttonClass()}>Open {longName(c)}</Link>
                  <Link href={`/teacher/diary?class=${c._id}`} className={buttonClass('plain')}>Diary</Link>
                  {tools && <Link href={`/teacher/tools?class=${c.classNumber}`} className={buttonClass('plain')}>AI tools</Link>}
                </div>
              </Card>
            );
          })}</Tiles>
        )}
    </Sheet>
  );
}
