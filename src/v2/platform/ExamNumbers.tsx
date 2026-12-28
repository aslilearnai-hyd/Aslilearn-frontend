import { useLocation, useSearch } from 'wouter';
import { format, parseISO } from 'date-fns';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Card, Head, Meter, Row, Stats } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { together, weak, type AllExams, type Office } from './analytics-rules';
import { nameOf, useBoards, useSchools } from './data';
import '../shared/office.css';

const HARD: [string, string][] = [['veryHard', 'Very hard'], ['hard', 'Hard'], ['medium', 'Medium'], ['easy', 'Easy'], ['veryEasy', 'Very easy']], KEYS = ['board', 'state', 'school'] as const;
const percent = (n: number) => `${Math.round(n)}%`, nice = (t: string) => (t === 'Unknown' ? 'No subject' : t[0].toUpperCase() + t.slice(1));

/** All exam results: how they spread, which subjects are hard, who does well. Board, state and school narrow it down. */
export default function ExamNumbers() {
  const q = new URLSearchParams(useSearch()), [here, go] = useLocation(), { data, isError, refetch } = useData<{ adminAnalytics: Office[]; globalAnalytics: AllExams }>('/api/ai/detailed-analytics'), schools = useSchools().data, boards = useBoards();
  const at = Object.fromEntries(KEYS.map((k) => [k, q.get(k) ?? ''])) as Record<(typeof KEYS)[number], string>, set = (key: (typeof KEYS)[number]) => (value: string) => { if (value) q.set(key, value); else q.delete(key); if (key !== 'school') q.delete('school'); go(`${here}${q.size ? `?${q}` : ''}`, { replace: true }); };
  const name = (o: Pick<Office, 'adminId' | 'adminName'>) => { const s = schools?.find((x) => x.id === o.adminId); return s ? nameOf(s) : o.adminName; }, all = data?.adminAnalytics ?? [], near = all.filter((o) => (!at.board || o.effectiveBoard === at.board) && (!at.state || o.state === at.state)), rows = near.filter((o) => !at.school || o.adminId === at.school);
  const choices = (values: (string | undefined)[], every: string, say = (v: string) => v) => [{ value: '', label: every }, ...[...new Set(values.filter((v): v is string => Boolean(v)))].sort().map((value) => ({ value, label: say(value) }))], states = choices(all.map((o) => o.state), 'All states');
  const t = together(rows), g = data?.globalAnalytics, whole = !at.board && !at.state && !at.school, low = weak(rows), graded = HARD.reduce((n, [k]) => n + (g?.difficultyAnalysis[k] ?? 0), 0);
  return (
    <Sheet note="Every exam result of the schools, counted together.">
      {!data || !g ? <Card>{isError ? <Failed what="The numbers" onRetry={() => void refetch()} /> : <Loading rows={8} label="Counting all results. This can take a moment." />}</Card> : <>
        <Card><div className="form-grid">
          <Select label="Board" options={choices(all.map((o) => o.effectiveBoard), 'All boards', boards.nameOf)} value={at.board} onChange={set('board')} />
          {states.length > 1 && <Select label="State" options={states} value={at.state} onChange={set('state')} />}
          <Select label="School" options={[{ value: '', label: 'All schools' }, ...near.map((o) => ({ value: o.adminId, label: name(o) }))]} value={at.school} onChange={set('school')} />
        </div></Card>
        <Stats items={[{ value: t.results.toLocaleString('en-IN'), title: 'Results', note: `in ${plural(rows.length, 'school')}`, picture: 'notebook' }, { value: t.results ? percent(t.average) : 'None', title: 'Average score', note: `${g.passThreshold}% is needed to pass`, picture: 'chart' }, { value: t.students.toLocaleString('en-IN'), title: 'Students', note: 'wrote at least one exam', picture: 'people' }, ...(whole ? [{ value: g.totalExams.toLocaleString('en-IN'), title: 'Exams', note: 'made for all schools', picture: 'practice' as const }] : [])]} />
        {!t.results ? <Card><Empty picture="chart" title="No results yet" text="The numbers come with the first exam that is handed in." /></Card> : <>
          <div className="side-by-side">
            <Card><Head title="How the scores spread" /><ul className="bars">{t.spread.map((s) => <li key={s.range}><p><b>{s.range}</b><span>{s.count}</span></p><Meter value={s.share} label={`${s.range}: ${percent(s.share)} of the results`} /></li>)}</ul></Card>
            <Card><Head title="By subject" note="Best first." /><ul className="bars">{t.subjects.map((s) => <li key={s.subject}><p><b>{nice(s.subject)}</b><span>{percent(s.averageScore)}</span></p><Meter value={s.averageScore} label={nice(s.subject)} /><small>{plural(s.totalExams, 'result')}, from {percent(s.lowestScore)} to {percent(s.highestScore)}</small></li>)}</ul></Card>
            <Card><Head title="By month" note="The average score." /><ul className="bars">{t.months.slice(-12).map((m) => <li key={m.month}><p><b>{format(parseISO(`${m.month}-01`), 'MMMM yyyy')}</b><span>{percent(m.averageScore)}</span></p><Meter value={m.averageScore} label={m.month} /><small>{plural(m.totalExams, 'result')}</small></li>)}</ul></Card>
            {whole && <Card><Head title="Better or worse?" note="The newer results of a student beside the older ones." /><ul className="bars">{([['Getting better', g.trendsAnalysis.improving], ['About the same', g.trendsAnalysis.stable], ['Getting worse', g.trendsAnalysis.declining]] as const).map(([w, n]) => <li key={w}><p><b>{w}</b><span>{plural(n, 'student')}</span></p><Meter value={(n / Math.max(1, g.trendsAnalysis.totalStudents)) * 100} label={w} /></li>)}</ul>
              {graded > 0 && <section className="report-group"><h3>How hard the exams were</h3><ul className="bars">{HARD.filter(([k]) => g.difficultyAnalysis[k]).map(([k, w]) => <li key={k}><p><b>{w}</b><span>{plural(g.difficultyAnalysis[k], 'exam')}</span></p><Meter value={(g.difficultyAnalysis[k] / graded) * 100} label={w} /></li>)}</ul></section>}</Card>}
            <Card><Head title="Best students" note="By the average of all their exams." /><ol className="rows best">{t.best.map((b, i) => <Row key={b.studentId} lead={<b className="place">{i + 1}</b>} title={b.studentName} note={[plural(b.totalExams, 'exam'), rows.length > 1 && name({ adminId: b.adminId, adminName: '' })].filter(Boolean).join(', ')} href={`/super-admin/analytics/students/${b.studentId}`}><b>{percent(b.averageScore)}</b></Row>)}</ol></Card>
          </div>
          {low.length > 0 && <Card><Head title="Schools to look after" note="Their average is below 60%." /><ul className="rows">{low.map((o) => <Row key={o.adminId} title={name(o)} note={plural(o.totalAttempts, 'result')} href={`/super-admin/analytics/schools/${o.adminId}`}><b>{percent(o.averageScore)}</b></Row>)}</ul></Card>}
          {rows.length > 1 && <Card><Head title="The schools beside each other" /><DataTable<Office> label="Schools" rows={rows} rowKey={(o) => o.adminId} empty={null} columns={[
            { key: 'name', head: 'School', sort: name, cell: (o) => <span className="person"><span><b>{name(o)}</b><small>{o.adminEmail}</small></span></span> }, { key: 'board', head: 'Board', wideOnly: true, cell: (o) => boards.nameOf(o.effectiveBoard) },
            { key: 'score', head: 'Average', sort: (o) => (o.totalAttempts ? o.averageScore : -1), cell: (o) => (o.totalAttempts ? percent(o.averageScore) : 'No results') }, { key: 'results', head: 'Results', sort: (o) => o.totalAttempts, cell: (o) => o.totalAttempts }, { key: 'students', head: 'Students', sort: (o) => o.uniqueStudents, cell: (o) => o.uniqueStudents }]} /></Card>}
        </>}
      </>}
    </Sheet>
  );
}
