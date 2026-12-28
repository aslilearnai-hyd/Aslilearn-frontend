import { useMemo, useState } from 'react';
import { Download, Pencil, Trash2, Undo2 } from 'lucide-react';
import { useLocation, useParams, useSearch } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { openAiToolRecordPdf } from '@/lib/ai-tool-record-pdf';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip } from '../kit/basics';
import { SearchBox, TextArea } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { readAnswer } from '../shared/answer';
import { lines } from '../shared/answer-parts';
import { AnswerView } from '../shared/AnswerView';
import { Facts } from '../shared/Facts';
import { useSave } from '../data/save';
import { canChange, deliveredOf, groupsOf, withChanges, type StoredText } from './text-rules';
import { dayOf, HERE, noteChange, placeOf, TEXTS } from './Texts';
import { toolName } from '../shared/tool-names';
import '../shared/office.css';

/** The written-out text for a changed one. Readers mix both copies, so it must say nothing else: if it would, only the title stays. */
function writtenOut(tool: string, shape: unknown, title: string) {
  const only = readAnswer(tool, { content: '', rawData: shape }, title), text = lines(only, String).map((l) => `${{ title: '# ', head: '## ', text: '' }[l.kind]}${l.text}`).join('\n\n');
  return JSON.stringify(readAnswer(tool, { content: text, rawData: shape }, title)) === JSON.stringify(only) ? text : `# ${only.title}`;
}
/** Every sentence stands in its own box, so the shape of the text cannot break. A text without a shape is one box. */
function Change({ text, close }: { text: StoredText; close: () => void }) {
  const title = text.topic || toolName(text.toolName), root = text.metadata?.structuredContent, groups = useMemo(() => (readAnswer(text.toolName, { content: '', rawData: root }, title).parts.length ? groupsOf(root) : []), [text.toolName, root, title]), [typed, setTyped] = useState<Record<string, string>>({}), [out, setOut] = useState<string[]>([]), [plain, setPlain] = useState(text.content ?? ''), [find, setFind] = useState(''), save = useSave<object>('PATCH', `${TEXTS}/document/${text._id}`, [TEXTS]);
  const same = groups.flatMap((g) => g.leaves).filter((l) => (typed[l.at[0]] ?? l.text) !== l.text), changed = groups.length ? same.length + out.length : plain !== text.content ? 1 : 0, empty = groups.length ? same.some((l) => !typed[l.at[0]].trim()) : !plain.trim(), word = find.trim().toLowerCase();
  const run = () => {
    const saved = () => { noteChange(); close(); };
    if (!groups.length) return save.run({ content: plain }, 'The text is saved', saved);
    const shape = withChanges(root, Object.fromEntries(same.flatMap((l) => l.at.map((at) => [at, typed[l.at[0]]]))), groups.flatMap((g) => (out.includes(g.key) ? g.entry ?? [] : [])));
    save.run({ structuredContent: shape, content: writtenOut(text.toolName, shape, title) }, 'The text is saved', saved);
  };
  return (
    <Window open side onOpenChange={close} title="Change the text" note="Students and teachers get the new words at once." footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} disabled={!changed || empty} onClick={run}>{changed > 1 ? `Save ${changed} changes` : 'Save'}</Button></>}>
      {!groups.length ? <TextArea label="Text" rows={18} value={plain} onChange={(e) => setPlain(e.target.value)} /> : <>
        <SearchBox label="Words in the text" value={find} onChange={setFind} />
        {empty && <p className="field-error" role="alert">A box is empty. Write something in it.</p>}
        {groups.map((g) => { const gone = out.includes(g.key), leaves = word ? g.leaves.filter((l) => l.text.toLowerCase().includes(word)) : g.leaves; return leaves.length > 0 && (
          <section className="part" key={g.key} aria-label={g.title || 'Text'}>
            {(g.title || g.entry) && <div className="part-head"><h3>{g.title}</h3>{g.entry && <Button look="quiet" small icon={gone ? Undo2 : Trash2} aria-label={`${gone ? 'Keep' : 'Take out'} ${g.title}`} onClick={() => setOut(gone ? out.filter((k) => k !== g.key) : [...out, g.key])}>{gone ? 'Keep' : 'Take out'}</Button>}</div>}
            {gone ? <p className="soft">It goes when you save.</p> : leaves.map((l) => { const at = l.at[0], value = typed[at] ?? l.text; return <TextArea key={at} label={l.label} rows={Math.min(6, Math.ceil(value.length / 48) || 1)} value={value} onChange={(e) => setTyped({ ...typed, [at]: e.target.value })} />; })}
          </section>); })}
      </>}
    </Window>
  );
}

export default function TextPage() {
  const { id } = useParams<{ id: string }>(), q = useSearch(), [, go] = useLocation(), { toast } = useToast(), { data, isError, refetch } = useData<StoredText>(`${TEXTS}/document/${id}`), [edit, setEdit] = useState(false), [saving, setSaving] = useState(false), gone = useSave<void>('DELETE', `${TEXTS}/document/${id}`, [`${TEXTS}/children`, `${TEXTS}/records`, `${TEXTS}/dup`, `${TEXTS}/section`, `${TEXTS}/product`]);
  const answer = useMemo(() => data && readAnswer(data.toolName, { content: data.content, rawData: deliveredOf(data) }, data.topic || toolName(data.toolName)), [data]), back = `${HERE}${q ? `?${q}` : ''}`, away = Boolean(data?.metadata?.mergedInto) || data?.status === 'archived';
  const pdf = async () => { setSaving(true); await openAiToolRecordPdf(id).catch((e: Error) => toast({ title: 'The PDF could not be made', description: e.message, variant: 'destructive' })); setSaving(false); };
  if (!data || !answer) return <Sheet back={[back, 'Texts written by AI']}><Card>{isError ? <Failed what="The text" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the text" />}</Card></Sheet>;
  return (
    <Sheet title={answer.title} note={placeOf(data)} back={[back, 'Texts written by AI']} actions={<><Button look="plain" icon={Download} busy={saving} onClick={() => void pdf()}>PDF</Button>{canChange(data) && <Button icon={Pencil} onClick={() => setEdit(true)}>Change</Button>}</>}>
      <Card>
        <Facts items={[['Tool', toolName(data.toolName)], ['Board', data.board], ['Product', data.productCategory], ['Written on', dayOf(data)], ['Written from', data.metadata?.bookTitle || (data.sourceType === 'book_rag' ? 'A book' : 'What the AI knows, no book')]]} />
        {away && <p className="found"><Chip>Put away</Chip> Students and teachers do not get this text. Another one like it stays.</p>}
        {!canChange(data) && <p className="soft found">The words of this text cannot be changed yet: the server would keep giving the old ones to students. If something is wrong, delete it.</p>}
        <div className="card-actions"><Sure trigger={<Button look="quiet" icon={Trash2}>Delete this text</Button>} title="Delete this text?" note="It is gone for good. Students and teachers then get another text of this chapter, or the AI writes a new one." yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The text is deleted', () => { noteChange(); done(); go(back); })} /></div>
      </Card>
      <AnswerView answer={answer} subject={data.subject} />
      {edit && <Change text={data} close={() => setEdit(false)} />}
    </Sheet>
  );
}
