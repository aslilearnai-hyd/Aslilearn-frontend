import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useLocation, useParams } from 'wouter';
import { useToast } from '@/hooks/use-toast';
import { api, ApiError, useData } from '../data/api';
import { trouble } from '../data/trouble';
import { Sheet } from '../frame/Frame';
import { Button, Card } from '../kit/basics';
import { SearchBox } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { classWords, plural, typedWords } from '../lib/text';
import { TYPES } from '../shared/lesson';
import { useTyped } from '../shared/address';
import { useQueryClient } from '@tanstack/react-query';
import { SubjectWindow, useBoardChoice } from './Content';
import { classOf, plain, type Item, type SubjectRow } from './content-rules';
import { ContentTable } from './ContentTable';
import { ItemWindow } from './ItemWindow';
import '../shared/office.css';

const SUBJECTS = '/api/super-admin/subjects';

/** The server refuses while things of another class hang on this subject, and offers to move them. */
function DeleteSubject({ subject, items, back }: { subject: SubjectRow; items: number; back: string }) {
  const [asking, setAsking] = useState<'' | 'delete' | string>(''), [busy, setBusy] = useState(false), client = useQueryClient(), { toast } = useToast(), [, go] = useLocation(), move = asking !== '' && asking !== 'delete';
  const run = async () => {
    setBusy(true);
    try {
      await api(`${SUBJECTS}/${subject._id}${move ? '?reassign=true' : ''}`, { method: 'DELETE' });
      toast({ title: 'The subject is deleted' }); setAsking(''); go(back);
      void client.invalidateQueries({ predicate: (q) => String(q.queryKey[1]).startsWith('/api/super-admin/') });
    } catch (e) { if (e instanceof ApiError && e.code === 'SUBJECT_HAS_OTHER_CLASS_CONTENT') setAsking(e.message); else toast({ ...trouble(e), variant: 'destructive' }); }
    setBusy(false);
  };
  return <Window open={Boolean(asking)} onOpenChange={(o) => setAsking(o ? 'delete' : '')} title={move ? 'Something of another class is in it' : `Delete ${plain(subject.name)}?`} note={move ? `${asking} They can be moved to the same subject of their own class first.` : `${classWords(classOf(subject))} loses this subject, and ${plural(items, 'item')} in it ${items === 1 ? 'is' : 'are'} hidden.`} trigger={<Button look="plain" icon={Trash2}>Delete</Button>}
    footer={<><Button look="plain" onClick={() => setAsking('')}>Cancel</Button><Button look="danger" busy={busy} onClick={() => void run()}>{move ? 'Move them and delete' : 'Delete'}</Button></>}>{null}</Window>;
}

export default function SubjectContent() {
  const { id } = useParams<{ id: string }>(), subjects = useData<SubjectRow[]>(SUBJECTS), content = useData<Item[]>('/api/super-admin/content'), choice = useBoardChoice(), [typed, setTyped] = useTyped(), [type, setType] = useState(''), [open, setOpen] = useState<'add' | 'change' | null>(null), s = subjects.data?.find((x) => x._id === id);
  const failed = subjects.isError || content.isError, back = s ? `/super-admin/content?${new URLSearchParams({ board: s.board, ...(s.productCategory && { product: s.productCategory }), class: classOf(s) })}` : '/super-admin/content';
  if (!subjects.data || !content.data || !s) return <Sheet title="Subject" back={[back, 'All subjects']}><Card>{failed ? <Failed what="The subject" onRetry={() => { void subjects.refetch(); void content.refetch(); }} /> : !subjects.data || !content.data ? <Loading rows={6} label="Loading the subject" /> : <Empty picture="books" title="This subject is not here" text="It may have been deleted. Look for it in the list of subjects." />}</Card></Sheet>;
  const all = content.data.filter((c) => c.subject?._id === id), words = typedWords(typed), list = all.filter((c) => (!type || c.type === type) && words.every((w) => `${c.title} ${c.topic ?? ''} ${c.description ?? ''} ${c.chapter ?? ''}`.toLowerCase().includes(w)));
  const kinds = TYPES.filter((t) => all.some((c) => c.type === t.type)).map((t) => ({ value: t.type, label: `${t.many} (${all.filter((c) => c.type === t.type).length})` })), at = { board: s.board, product: s.productCategory ?? '', cls: classOf(s) };
  return (
    <Sheet back={[back, 'All subjects']} title={plain(s.name)} note={[choice.nameOf(s.board), choice.products.find((p) => p.value === s.productCategory)?.label, s.stateName, classWords(at.cls)].filter(Boolean).join(', ')} actions={<><DeleteSubject subject={s} items={all.length} back={back} /><Button look="plain" icon={Pencil} onClick={() => setOpen('change')}>Change</Button><Button icon={Plus} onClick={() => setOpen('add')}>Add content</Button></>}>
      <Card>{all.length === 0 ? <Empty picture="books" title="Nothing in this subject yet" text="Add a book, a video or notes. Students see them at once."><Button onClick={() => setOpen('add')}>Add content</Button></Empty> : <>
        <div className="find-line"><SearchBox label="Title or topic" value={typed} onChange={setTyped} />{kinds.length > 1 && <Select hideLabel label="Kind" options={[{ value: '', label: `All kinds (${all.length})` }, ...kinds]} value={type} onChange={setType} />}</div>
        <ContentTable key={type} items={list} cls={at.cls} /></>}</Card>
      {open === 'add' && <ItemWindow subject={s} close={() => setOpen(null)} />}{open === 'change' && <SubjectWindow subject={s} at={at} close={() => setOpen(null)} />}
    </Sheet>
  );
}
