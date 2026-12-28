import { useState } from 'react';
import { ChevronRight, Send } from 'lucide-react';
import { Link } from 'wouter';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { plural, studyTime } from '../lib/text';
import { useSave } from '../data/save';
import type { Report } from '../shared/SchoolWeek';
import { useWeek, WeekPick, weekWords } from '../shared/WeekPick';
import { useTyped } from '../shared/address';
import '../shared/office.css';

export const REPORTS = '/api/super-admin/impact-reports';
type Sent = { data?: { email?: { sent?: number; skipped?: number; failed?: number } | null } };

/** What every school did in one week. The kept numbers come at once, the newly counted ones a moment later. */
export default function SchoolReports() {
  const week = useWeek(), path = `${REPORTS}?weekStart=${week}`, kept = useData<{ schools: Report[] }>(path), fresh = useData<{ schools: Report[] }>(`${path}&build=1`, { retry: false, staleTime: 60_000, refetchOnWindowFocus: false }), [text, setText] = useTyped(), send = useSave<{ force: true; weekStart: string }, Sent>('POST', `${REPORTS}/run`, [REPORTS]);
  const [mails, setMails] = useState(''), rows = (fresh.data ?? kept.data)?.schools, people = (rows ?? []).reduce((n, r) => n + (r.studentsIssued ?? 0) + (r.teachersIssued ?? 0), 0), word = text.trim().toLowerCase(), found = rows?.filter((r) => !word || `${r.schoolName} ${r.location}`.toLowerCase().includes(word)) ?? [];
  return (
    <Sheet note="What students and teachers did in each school. A report can be saved as a PDF for the school." actions={<Sure safe trigger={<Button look="plain" icon={Send}>Send by email</Button>} title="Send the weekly reports?" note={`Every student and teacher with an email gets their own report of ${weekWords(week)}, in all schools. Who got this week's report before gets it once more. ${people > 500 ? `The app sends at most 500, and there are ${people.toLocaleString('en-IN')} people. The others get nothing, also when you send again.` : ''}`} yes="Send them" busy={send.busy}
      run={(done) => send.run({ force: true, weekStart: week }, 'The reports are made', (a) => { const m = a.data?.email; done(); setMails(m ? `${plural(m.sent ?? 0, 'email')} sent${m.skipped ? `, ${m.skipped} not sent because an email address or the email service is missing` : ''}${m.failed ? `, ${m.failed} failed` : ''}.` : 'The reports are made. No email was sent.'); })} />}>
      <Card>
        <WeekPick />
        {mails && <p className="found" role="status"><b>{mails}</b></p>}
        <div className="find-line"><SearchBox label="Search a school" value={text} onChange={setText} /></div>
        {!rows ? (kept.isError && fresh.isError ? <Failed what="The reports" onRetry={() => { void kept.refetch(); void fresh.refetch(); }} /> : <Loading rows={6} label="Loading the reports" />) : <>
          <p className="soft found" role="status">{fresh.isFetching ? 'Counting the newest numbers' : fresh.isError ? 'The newest numbers could not be counted. These are the ones from before.' : 'Counted just now.'}</p>
          <DataTable<Report> label="Schools" rows={found} rowKey={(r) => r.adminId} empty={<Empty picture="chart" title="No school here" text={word ? 'Try another name.' : 'Reports come when a school has students.'} />} columns={[
            { key: 'name', head: 'School', sort: (r) => r.schoolName, cell: (r) => <span className="person"><span><b>{r.schoolName || 'School'}</b><small>{r.location}</small></span></span> },
            { key: 'students', head: 'Students', sort: (r) => r.studentsAccessed ?? 0, cell: (r) => `${r.studentsAccessed ?? 0} of ${r.studentsIssued ?? 0}` }, { key: 'teachers', head: 'Teachers', sort: (r) => r.teachersLoggedIn ?? 0, cell: (r) => `${r.teachersLoggedIn ?? 0} of ${r.teachersIssued ?? 0}` },
            { key: 'time', head: 'Time', wideOnly: true, sort: (r) => r.totalMinutesSpent ?? 0, cell: (r) => studyTime(r.totalMinutesSpent ?? 0) }, { key: 'ai', head: 'AI', wideOnly: true, sort: (r) => r.aiExplanationsCount ?? 0, cell: (r) => r.aiExplanationsCount ?? 0 },
            { key: 'do', head: '', cell: (r) => <Link className={buttonClass('plain', true)} href={`/super-admin/impact/${r.adminId}?week=${week}`} aria-label={`Open ${r.schoolName}`}>Open<ChevronRight aria-hidden="true" /></Link> }]} />
        </>}
      </Card>
    </Sheet>
  );
}
