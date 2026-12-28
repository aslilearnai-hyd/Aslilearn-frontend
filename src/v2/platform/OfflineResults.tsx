import { useState } from 'react';
import { Trash2, UploadCloud, UserCheck, UserPlus } from 'lucide-react';
import { useLocation, useSearch } from 'wouter';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, Card, Head } from '../kit/basics';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { classWords, plural } from '../lib/text';
import { useSave } from '../data/save';
import { nameOf, useSchools } from './data';
import { FromFile } from '../shared/FromFile';
import { SheetTable } from '../shared/SheetTable';
import { testDay, testName, type Batch, type Pupil, type Sheet as Paper } from '../shared/papers';
import { EXAMPLE, sameName } from './offline-rules';
import '../shared/office.css';

const OMR = '/api/super-admin/omr-results';
const of = (p: Pupil) => [p.classNumber && `${classWords(p.classNumber)}${p.section}`, p.email].filter(Boolean).join(', ');
type Assign = { adminId: string; assignments: { rowId: string; userId: string | null }[] };

function StudentWindow({ row, pupils, busy, save, close }: { row: Paper; pupils: Pupil[]; busy: boolean; save: (userId: string | null) => void; close: () => void }) {
  const [id, setId] = useState(row.userId ?? '');
  return (
    <Window open onOpenChange={close} title={row.candidateName || `Sheet ${row.candidateId}`} note={`Number on the sheet: ${row.candidateId}. The next tests with this number go to the same student.`}
      footer={<><Button look="plain" onClick={close}>Cancel</Button>{row.userId && <Button look="plain" busy={busy} onClick={() => save(null)}>Take the student away</Button>}<Button busy={busy} disabled={!id || id === row.userId} onClick={() => save(id)}>Save</Button></>}>
      <Select label="Student" options={pupils.map((p) => ({ value: p._id, label: p.fullName || p.email, note: of(p) }))} value={id} onChange={setId} />
    </Window>
  );
}

function Test({ batch, school, pupils }: { batch: Batch; school: string; pupils: Pupil[] }) {
  const path = `${OMR}/batches/${batch._id}`, { data, isError, refetch } = useData<{ rows: Paper[] }>(`${path}?adminId=${school}`), [edit, setEdit] = useState<Paper | null>(null);
  const assign = useSave<Assign>('POST', `${path}/assign`, [OMR]), gone = useSave<void>('DELETE', `${path}?adminId=${school}`, [OMR]), rows = data?.rows ?? [], open = rows.filter((r) => !r.userId), fits = sameName(rows, pupils);
  return (
    <Card>
      <Head title={testName(batch)} note={[testDay(batch), plural(batch.rowCount, 'sheet'), batch.sourceFileName !== testName(batch) && batch.sourceFileName].filter(Boolean).join(', ')}><Sure trigger={<Button look="quiet" icon={Trash2}>Delete this test</Button>} title={`Delete ${testName(batch)}?`} note={`${plural(batch.rowCount, 'result')} of this test are gone for good, for the school and its students too.`} yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The test is deleted', done)} /></Head>
      {!data ? (isError ? <Failed what="The results" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the results" />) : <>
        {open.length > 0 && <div className="chosen"><p><b>{plural(open.length, 'sheet')}</b> {open.length === 1 ? 'has' : 'have'} no student yet. A student sees only the sheets with their name.</p>{fits.length > 0 && <Button small icon={UserCheck} busy={assign.busy} onClick={() => assign.run({ adminId: school, assignments: fits }, `${plural(fits.length, 'sheet')} got a student`)}>Give {fits.length} by name</Button>}</div>}
        <SheetTable rows={rows} last={{ key: 'do', head: '', cell: (r) => <Button look="plain" small icon={UserPlus} aria-label={`Student of sheet ${r.candidateId}`} onClick={() => setEdit(r)}>{r.userId ? 'Change' : 'Choose'}</Button> }} /></>}
      {edit && <StudentWindow row={edit} pupils={pupils} busy={assign.busy} save={(userId) => assign.run({ adminId: school, assignments: [{ rowId: edit._id, userId }] }, userId ? 'The sheet has its student' : 'The sheet has no student any more', () => setEdit(null))} close={() => setEdit(null)} />}
    </Card>
  );
}

export default function OfflineResults() {
  const q = new URLSearchParams(useSearch()), school = q.get('school') ?? '', [, go] = useLocation(), schools = useSchools(), [file, setFile] = useState(false), on = { enabled: Boolean(school) }, batches = useData<Batch[]>(`${OMR}/batches?adminId=${school}`, on), pupils = useData<Pupil[]>(`${OMR}/students?adminId=${school}`, on).data ?? [];
  const set = (part: Record<string, string>) => go(`/super-admin/offline-results?${new URLSearchParams(part)}`, { replace: true }), list = batches.data ?? [], batch = list.find((b) => b._id === q.get('test')) ?? list[0];
  return (
    <Sheet note="Results of tests on paper, from the scanner of the answer sheets." actions={school ? <Button icon={UploadCloud} onClick={() => setFile(true)}>Upload results</Button> : undefined}>
      <Card>{schools.isError && !schools.data ? <Failed what="The schools" onRetry={() => void schools.refetch()} /> : <div className="form-line">
        <Select label="School" options={(schools.data ?? []).map((s) => ({ value: s.id, label: nameOf(s) }))} value={school} onChange={(id) => set({ school: id })} />
        {list.length > 1 && <Select label="Test" options={list.map((b) => ({ value: b._id, label: testName(b), note: testDay(b) }))} value={batch._id} onChange={(test) => set({ school, test })} />}</div>}
        {!school && <Empty picture="paper" title="Which school?" text="Choose a school to see its tests on paper, or to upload new ones." />}
        {school && (batches.isError && !batches.data ? <Failed what="The tests" onRetry={() => void batches.refetch()} /> : !batches.data ? <Loading rows={3} label="Loading the tests" /> : !list.length && <Empty picture="paper" title="No tests on paper yet" text="Upload the score list that the scanner makes."><Button onClick={() => setFile(true)}>Upload results</Button></Empty>)}
      </Card>
      {batch && <Test key={batch._id} batch={batch} school={school} pupils={pupils} />}
      {file && <FromFile<{ data: { batch: Batch; parseErrors: { row: number; reason: string }[]; autoAssigned: number } }> title="Upload results" note={`For ${nameOf(schools.data?.find((s) => s.id === school) ?? { name: 'this school' })}`} example={{ name: 'results-example.csv', rows: EXAMPLE }} to={{ path: `${OMR}/upload`, more: { adminId: school }, maxMb: 15 }}
        read={({ data: d }) => { set({ school, test: d.batch._id }); return { said: `${plural(d.batch.rowCount, 'result')} added, ${d.autoAssigned} with a student`, wrong: d.parseErrors.map((e) => `Line ${e.row}: ${e.reason}`), advice: 'To add them, delete this test here, correct the file and send all of it again. Sending only these lines would make a second test.' }; }} refresh={OMR} close={() => setFile(false)} />}
    </Sheet>
  );
}
