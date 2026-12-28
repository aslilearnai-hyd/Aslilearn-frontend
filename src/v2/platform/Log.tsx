import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { DateField } from '../kit/DateField';
import { SearchBox } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Pages } from '../kit/Pages';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { Facts } from '../shared/Facts';
import { inWords, outcome, WHO, type LogLine } from './analytics-rules';
import '../shared/office.css';

const KINDS = [['', 'Everything'], ['.create', 'New or sent'], ['.update', 'Changed'], ['.delete', 'Deleted'], ['auth.login', 'Signed in'], ['password', 'Passwords'], ['.read', 'Only looked at']].map(([value, label]) => ({ value, label }));
const when = (at: string) => format(new Date(at), 'd MMM yyyy, HH:mm'), person = (l: LogLine) => l.actor?.name || l.actor?.email || 'Nobody signed in';

/** Who did what in the app, newest first. */
export default function Log() {
  const [kind, setKind] = useState(''), [text, setText] = useState(''), [asked, setAsked] = useState(''), [from, setFrom] = useState(''), [to, setTo] = useState(''), [page, setPage] = useState(1), [open, setOpen] = useState<LogLine | null>(null);
  useEffect(() => { const t = setTimeout(() => { setAsked(text.trim()); setPage(1); }, 350); return () => clearTimeout(t); }, [text]);
  // the server finds a word in the person or in the thing when it gets it for both
  const { data, isError, refetch } = useData<{ items: LogLine[]; total: number; totalPages: number }>(`/api/super-admin/audit-logs?${new URLSearchParams({ page: `${page}`, limit: '40', ...(kind && { action: kind }), ...(asked && { q: asked, actor: asked }), ...(from && { from }), ...(to && { to }) })}`, { placeholderData: (old) => old, refetchOnWindowFocus: false }), today = new Date(), again = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1); };
  return (
    <Sheet note="Who did what, and when. Newest first.">
      <Card>
        <div className="find-line"><SearchBox label="Search a person, a school or a word" value={text} onChange={setText} /></div>
        <div className="form-grid"><Select label="What" options={KINDS} value={kind} onChange={again(setKind)} /><DateField label="From" optional value={from} max={today} onChange={again(setFrom)} /><DateField label="To" optional value={to} max={today} onChange={again(setTo)} /></div>
        {!data ? (isError ? <Failed what="The log" onRetry={() => void refetch()} /> : <Loading rows={8} label="Loading the log" />) : <>
          {data.total > 0 && <p className="soft found" role="status">{plural(data.total, 'entry', 'entries')}</p>}
          <DataTable<LogLine> key={page} label="Log" step={40} rows={data.items} rowKey={(l) => l._id} empty={<Empty picture="notebook" title="Nothing found" text="Try another word, or other days." />} columns={[
            { key: 'what', head: 'What', cell: (l) => <span className="person"><span><b>{inWords(l)}</b>{(l.target?.label || l.target?.email) && <small>{l.target.label || l.target.email}</small>}</span></span> },
            { key: 'who', head: 'Who', cell: (l) => <span className="person"><span>{person(l)}<small>{WHO[l.actor?.role ?? ''] ?? ''}</small></span></span> }, { key: 'when', head: 'When', cell: (l) => when(l.at) }, { key: 'how', head: 'Result', cell: (l) => { const o = outcome(l.statusCode); return <Chip tone={o.tone}>{o.words}</Chip>; } },
            { key: 'do', head: '', cell: (l) => <Button look="plain" small aria-label={`More about: ${inWords(l)}`} onClick={() => setOpen(l)}>More</Button> }]} />
          <Pages page={page} pages={data.totalPages} onChange={setPage} back="Newer" on="Older" />
        </>}
      </Card>
      {open && <Window open side onOpenChange={() => setOpen(null)} title={inWords(open)} note={when(open.at)}><div className="log-more"><Facts items={[['Who', person(open)], ['Email', open.actor?.email], ['Role', WHO[open.actor?.role ?? '']], ['About', open.target?.label || open.target?.email], ['Result', `${outcome(open.statusCode).words}${open.statusCode ? ` (${open.statusCode})` : ''}`], ['Fields sent', open.meta?.bodyKeys?.join(', ')], ['Address in the server', `${open.method} ${open.path}`], ['Internet address (IP)', open.ip]]} /></div></Window>}
    </Sheet>
  );
}
