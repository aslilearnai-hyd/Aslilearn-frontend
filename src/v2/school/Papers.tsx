import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Card, Head } from '../kit/basics';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { plural } from '../lib/text';
import { useAddress } from '../shared/address';
import { testDay, testName, type Batch, type Sheet as Paper } from '../shared/papers';
import { SheetTable } from '../shared/SheetTable';
import '../shared/office.css';

const TESTS = '/api/admin/omr-results/batches';
function Test({ batch }: { batch: Batch }) {
  const { data, isError, refetch } = useData<{ rows: Paper[] }>(`${TESTS}/${batch._id}`), open = data?.rows.filter((r) => !r.userId).length ?? 0;
  return (
    <Card>
      <Head title={testName(batch)} note={[testDay(batch), plural(batch.rowCount, 'sheet')].join(', ')} />
      {open > 0 && <p className="soft points">{plural(open, 'sheet')} without a student. Tell AsliLearn whose they are;
        until then the student does not see the result.</p>}
      {data ? <SheetTable rows={data.rows} /> : isError ? <Failed what="The results" onRetry={() => void refetch()} />
        : <Loading rows={6} label="Loading the results" />}
    </Card>
  );
}

/** Only to look at: AsliLearn uploads the tests and gives each sheet its student. */
export default function Papers() {
  const { data, isError, refetch } = useData<Batch[]>(TESTS), { q, set } = useAddress(), batch = data?.find((b) => b._id === q.get('test')) ?? data?.[0];
  return (
    <Sheet note="Tests on paper, read by the scanner of the answer sheets.">
      {!batch || !data ? <Card>{!data ? (isError ? <Failed what="The tests" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the tests" />)
        : <Empty picture="paper" title="No tests on paper yet" text="AsliLearn uploads them from the scanner. Then the results show here." />}</Card> : <>
        {data.length > 1 && <Card><div className="form-line"><Select label="Test" value={batch._id} onChange={(v) => set('test', v)}
          options={data.map((b) => ({ value: b._id, label: testName(b), note: testDay(b) }))} /></div></Card>}
        <Test key={batch._id} batch={batch} />
      </>}
    </Sheet>
  );
}
