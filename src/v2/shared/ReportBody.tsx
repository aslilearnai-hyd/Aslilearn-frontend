import { Row } from '../kit/basics';
import { toolNamed } from './tool-names';
import { reportGroups, type Digest } from './report';

/** All numbers of a student or teacher, in groups. `own`: the person reads about their own week. */
export function ReportBody({ m, role, own = false }: { m: NonNullable<Digest['metrics']>; role: 'student' | 'teacher'; own?: boolean }) {
  return <>
    {reportGroups(m, role, own).map((g) => (
      <section key={g.title} className="report-group">
        <h3>{g.title}</h3>
        <dl className="numbers">{g.tiles.map((t) => <div key={t.label}><dt>{t.label}</dt><dd>{t.value}</dd>{t.hint && <dd className="soft">{t.hint}</dd>}</div>)}</dl>
        {g.title === 'Exams' && m.exams?.length ? <ul>{m.exams.map((e, i) => <Row key={i} title={e.title} note={`${e.obtainedMarks ?? 0} of ${e.totalMarks ?? 0} marks`}><b>{e.percentage ?? 0}%</b></Row>)}</ul> : null}
        {g.title === 'Offline results' && m.omrResults?.length ? <ul>{m.omrResults.map((e, i) => <Row key={i} title={e.title} note={[`${e.totalMarks ?? 0}${e.maxMarks ? ` of ${e.maxMarks}` : ''} marks`, e.rank ? `rank ${e.rank}` : ''].filter(Boolean).join(', ')}><b>{e.percentage ?? 0}%</b></Row>)}</ul> : null}
      </section>
    ))}
    {m.topSubjectsDetailed?.length ? <section className="report-group"><h3>{own ? 'Subjects you used most' : 'Most used subjects'}</h3><ul>{m.topSubjectsDetailed.map((s) => <Row key={s.subject} title={s.subject} note={`${s.sessions ?? 0} sessions`}><b>{s.pct ?? 0}%</b></Row>)}</ul></section> : null}
    {m.toolsUsed?.length ? <section className="report-group"><h3>{own ? 'Tools you used' : 'Tools used'}</h3><ul>{m.toolsUsed.map((t) => <Row key={t.name} title={toolNamed(t.name)}><b>{t.count ?? 0}</b></Row>)}</ul></section> : null}
  </>;
}
