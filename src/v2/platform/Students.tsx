import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { Link } from 'wouter';
import { useApi } from '../data/api';
import { Sheet } from '../frame/Frame';
import { buttonClass, Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox } from '../kit/Field';
import { Pages } from '../kit/Pages';
import { Empty, Failed, Loading } from '../kit/States';
import { classWords, plural } from '../lib/text';
import { dayWords } from '../lib/dates';
import { useTyped } from '../shared/address';
import '../shared/office.css';

type Student = { id: string; fullName: string; email: string; classNumber?: string; section?: string; schoolName?: string; isActive: boolean; lastLogin: string | null };
export const classOf = (s: Pick<Student, 'classNumber' | 'section'>) => (s.classNumber ? `${classWords(s.classNumber)}${s.section ? ` ${s.section}` : ''}` : '');

/** Any student of any school. The server searches and sends 25 at a time. */
export default function Students() {
  const [text, setText] = useTyped(), [asked, setAsked] = useState(''), [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => { setAsked(text.trim()); setPage(1); }, 350); return () => clearTimeout(t); }, [text]);
  const { data, isError, refetch } = useApi<{ data: Student[]; pagination?: { total: number; pages: number } }>(`/api/super-admin/students?${new URLSearchParams({ page: `${page}`, limit: '25', ...(asked && { search: asked }) })}`, { placeholderData: (old) => old }), total = data?.pagination?.total ?? 0;
  return (
    <Sheet note="Find any student and see what they do in the app.">
      <Card>
        <div className="find-line"><SearchBox label="Search a name, email or school" value={text} onChange={setText} /></div>
        {!data ? (isError ? <Failed what="The students" onRetry={() => void refetch()} /> : <Loading rows={8} label="Loading the students" />) : <>
          {total > 0 && <p className="soft found" role="status">{plural(total, 'student')}</p>}
          <DataTable<Student> key={`${asked}${page}`} label="Students" step={25} rows={data.data} rowKey={(s) => s.id} empty={<Empty picture="people" title="No student found" text="Try a part of the name, the email or the school." />} columns={[
            { key: 'name', head: 'Student', cell: (s) => <span className="person"><span><b>{s.fullName}</b><small>{s.email}</small></span></span> },
            { key: 'class', head: 'Class', cell: classOf }, { key: 'school', head: 'School', cell: (s) => s.schoolName || 'Own account' },
            { key: 'last', head: 'Last sign-in', cell: (s) => (s.isActive ? dayWords(s.lastLogin) || 'Never' : <Chip tone="warn">Switched off</Chip>) },
            { key: 'do', head: '', cell: (s) => <Link className={buttonClass('plain', true)} href={`/super-admin/analytics/students/${s.id}`} aria-label={`Open ${s.fullName}`}>Open<ChevronRight aria-hidden="true" /></Link> }]} />
          <Pages page={page} pages={data.pagination?.pages ?? 1} onChange={setPage} />
        </>}
      </Card>
    </Sheet>
  );
}
