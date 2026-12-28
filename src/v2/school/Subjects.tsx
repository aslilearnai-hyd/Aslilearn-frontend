import { Link } from 'wouter';
import { Sheet } from '../frame/Frame';
import { useReach } from '../frame/reach';
import { Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectIcon } from '../kit/Thing';
import { typedWords } from '../lib/text';
import { useTyped } from '../shared/address';
import { shortName } from '../shared/people';
import { useClasses, useSubjects } from './data';
import { holds, type Subject } from './subject-rules';
import '../shared/office.css';

/** Only to look at: a subject belongs to all schools, so classes and teachers are changed on their own pages. */
export default function Subjects() {
  const s = useSubjects(), c = useClasses(), reach = useReach(), [typed, setTyped] = useTyped(),
    words = typedWords(typed), of = (x: Subject) => c.classes!.filter((k) => holds(k, x));
  const rows = s.subjects?.filter((x) => words.every((w) => `${x.title} ${x.teachers.map((t) => t.fullName).join(' ')}`.toLowerCase().includes(w)));
  return (
    <Sheet note="AsliLearn makes the subjects. You give them to classes and teachers on the page of the class or the teacher.">
      <Card>
        {!rows || !c.classes ? (s.failed || c.failed ? <Failed what="The subjects" onRetry={() => { s.retry(); c.retry(); }} />
          : <Loading rows={6} label="Loading the subjects" />) : <>
          <div className="find-line"><SearchBox label="Subject or teacher" value={typed} onChange={setTyped} /></div>
          <DataTable<Subject> label="Subjects" rows={rows} rowKey={(x) => x._id}
            empty={<Empty picture="books" title={typed ? 'No subject fits' : 'No subjects yet'}
            text={typed ? 'Try another word.' : 'AsliLearn adds them for the board of your school.'} />} columns={[
            { key: 'name', head: 'Subject', sort: (x) => x.title, cell: (x) => <span className="person"><SubjectIcon
              name={x.title} /><span><b>{x.title}</b></span></span> },
            { key: 'classes', head: 'Classes', cell: (x) => (of(x).length ? of(x).map((k, i) => <span key={k.id}>{i > 0 && ', '}
              {reach('/admin/classes') ? <Link href={`/admin/classes/${k.id}`} className="link">{shortName(k)}</Link> : shortName(k)}</span>)
                : <Chip>In no class</Chip>) },
            { key: 'teachers', head: 'Teachers', cell: (x) => x.teachers.map((t) => t.fullName).join(', ')
              || <Chip tone={of(x).length ? 'warn' : 'info'}>No teacher</Chip> },
          ]} />
        </>}
      </Card>
    </Sheet>
  );
}
