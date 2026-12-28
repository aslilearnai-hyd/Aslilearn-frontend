import { useState } from 'react';
import { Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { api, useData } from '../data/api';
import { saveText } from '../data/download';
import { Button, Card, Head, Meter } from '../kit/basics';
import { Segment } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { csv } from '../lib/text';

type BoardLine = { board: string; boardName: string; students: number; exams: number; totalAttempts: number; averageScore: string; participationRate: string };
/** `file`: how the server calls the list behind the number. */
const NUMBERS = {
  students: { label: 'Students', of: (b: BoardLine) => b.students, file: 'students' }, exams: { label: 'Exams', of: (b: BoardLine) => b.exams, file: '' }, results: { label: 'Results', of: (b: BoardLine) => b.totalAttempts, file: 'attempts' },
  score: { label: 'Average score', of: (b: BoardLine) => Math.round(+b.averageScore), file: 'scores' }, took: { label: 'Took an exam', of: (b: BoardLine) => Math.round(+b.participationRate), file: 'participation' },
};
type What = keyof typeof NUMBERS;

/** The boards beside each other, one number at a time. */
export function BoardsCompared() {
  const { data, isError, refetch } = useData<BoardLine[]>('/api/super-admin/boards/analytics/comparison'), [what, setWhat] = useState<What>('students'), [busy, setBusy] = useState(false), { toast } = useToast();
  const { label, of, file } = NUMBERS[what], percent = what === 'score' || what === 'took', rows = data ?? [], most = percent ? 100 : Math.max(1, ...rows.map(of));
  async function save() {
    setBusy(true);
    try {
      const list = file ? (await api<{ data: Record<string, unknown>[] }>(`/api/super-admin/boards/export?dataType=${file}`)).data : [];
      const heads = Object.keys(list[0] ?? {});
      saveText(csv(list.length ? [heads, ...list.map((r) => heads.map((h) => r[h]))] : [['Board', label], ...rows.map((b) => [b.boardName, of(b)])]), `boards-${what}.csv`);
    } catch (e) { toast({ title: 'The table was not saved', description: (e as Error).message, variant: 'destructive' }); } finally { setBusy(false); }
  }
  return (
    <Card>
      <Head title="Boards compared"><Button look="plain" small icon={Download} busy={busy} disabled={!rows.length} onClick={() => void save()}>Save as a table</Button></Head>
      {!data ? (isError ? <Failed what="The boards" onRetry={() => void refetch()} /> : <Loading rows={5} label="Loading the boards" />) : !rows.length ? <Empty picture="chart" title="Nothing to compare yet" text="Boards show here when they have schools." /> : <>
        <div className="compare-by"><Segment label="Compare by" options={(Object.keys(NUMBERS) as What[]).map((value) => ({ value, label: NUMBERS[value].label }))} value={what} onChange={setWhat} /></div>
        <ul className="bars">{rows.map((b) => <li key={b.board}><p><b>{b.boardName}</b><span>{of(b).toLocaleString('en-IN')}{percent && '%'}</span></p><Meter value={(of(b) / most) * 100} label={`${b.boardName}: ${label}`} /></li>)}</ul>
      </>}
    </Card>
  );
}
