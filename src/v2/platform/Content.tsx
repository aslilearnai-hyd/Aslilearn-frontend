import { useState } from 'react';
import { FolderOpen, Plus } from 'lucide-react';
import { useLocation, useSearch } from 'wouter';
import { useData } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, Card, Head, Tiles } from '../kit/basics';
import { TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { SubjectTile } from '../kit/SubjectTile';
import { classWords, plural } from '../lib/text';
import { isLost, plain, subjectsAt, type Item, type Place, type SubjectRow } from './content-rules';
import { ContentTable } from './ContentTable';
import { useSave } from '../data/save';
import { HUB, useBoards, useProducts } from './data';
import { STATES } from './school-rules';
import '../shared/office.css';

const SUBJECTS = '/api/super-admin/subjects', CLASSES = Array.from({ length: 12 }, (_, i) => ({ value: `${i + 1}`, label: `Class ${i + 1}` }));

/** The board decides if there is a product: only IIT has some. */
export function useBoardChoice() {
  const boards = useBoards(), products = useProducts().data ?? [];
  return { boards: (boards.data ?? []).filter((b) => b.isActive !== false && b.code !== HUB).map((b) => ({ value: b.code, label: b.name })), products: products.filter((p) => p.isActive !== false).map((p) => ({ value: p.code, label: p.label })), nameOf: boards.nameOf };
}

export function SubjectWindow({ subject, at, close }: { subject?: SubjectRow; at: Place; close: () => void }) {
  const [name, setName] = useState(subject ? plain(subject.name) : ''), [state, setState] = useState(subject?.stateName ?? ''), [tried, setTried] = useState(false), choice = useBoardChoice(), save = useSave<object>(subject ? 'PUT' : 'POST', subject ? `${SUBJECTS}/${subject._id}` : SUBJECTS, ['/api/super-admin/']);
  const noName = name.trim() ? '' : 'Write the name.', noState = at.board === 'STATE' && !state ? 'Choose the state.' : '';
  return (
    <Window open onOpenChange={close} title={subject ? `Change ${plain(subject.name)}` : 'New subject'} note={[choice.nameOf(at.board), choice.products.find((p) => p.value === at.product)?.label, classWords(at.cls)].filter(Boolean).join(', ')}
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={() => { setTried(true); if (!noName && !noState) save.run({ name: `${name.trim()}_${at.cls}`, board: at.board, classNumber: at.cls, productCategory: at.product, stateName: state }, subject ? 'The subject is saved' : 'The subject is added', close); }}>{subject ? 'Save' : 'Add the subject'}</Button></>}>
      <div className="form-grid"><TextField label="Name" placeholder="For example: Science" value={name} error={tried ? noName : ''} onChange={(e) => setName(e.target.value)} />
        {at.board === 'STATE' && <Select label="State" options={STATES.map((value) => ({ value, label: value }))} value={state} error={tried ? noState : ''} onChange={setState} />}</div>
    </Window>
  );
}

export default function Content() {
  const q = new URLSearchParams(useSearch()), [, go] = useLocation(), choice = useBoardChoice(), subjects = useData<SubjectRow[]>(SUBJECTS), content = useData<Item[]>('/api/super-admin/content'), [adding, setAdding] = useState(false), [lost, setLost] = useState(false);
  const board = q.get('board') ?? 'CBSE', iit = board === 'IIT', at: Place = { board, product: iit ? q.get('product') ?? choice.products[0]?.value ?? '' : '', cls: q.get('class') ?? '8' };
  const set = (part: Partial<{ board: string; product: string; class: string }>) => go(`/super-admin/content?${new URLSearchParams({ board, ...(iit && { product: at.product }), class: at.cls, ...part })}`, { replace: true });
  const list = subjects.data && subjectsAt(subjects.data, at), count = (s: SubjectRow) => content.data?.filter((c) => c.subject?._id === s._id && c.isActive !== false).length ?? 0, without = content.data?.filter(isLost) ?? [];
  return (
    <Sheet note="Books, videos and notes, by board, class and subject." actions={<Button icon={Plus} onClick={() => setAdding(true)}>Add a subject</Button>}>
      <Card>
        <div className="find-line"><Select label="Board" options={choice.boards} value={board} onChange={(b) => set({ board: b })} />{iit && <Select label="Product" options={choice.products} value={at.product} onChange={(product) => set({ product })} />}<Select label="Class" options={CLASSES} value={at.cls} onChange={(c) => set({ class: c })} /></div>
        {!list ? (subjects.isError ? <Failed what="The subjects" onRetry={() => void subjects.refetch()} /> : <Loading rows={5} label="Loading the subjects" />)
          : list.length ? <Tiles className="subjects">{list.map((s) => <SubjectTile key={s._id} name={plain(s.name) + (s.stateName ? `, ${s.stateName}` : '')} lessons={count(s)} href={`/super-admin/content/${s._id}`} />)}</Tiles>
            : <Empty picture="books" title={`No subjects in ${classWords(at.cls)} yet`} text="Add the first one. Then you can put books and videos in it."><Button onClick={() => setAdding(true)}>Add a subject</Button></Empty>}
      </Card>
      {without.length > 0 && <Card><Head title="Content without a subject" note={`${plural(without.length, 'item')} belonged to subjects that were deleted. Students cannot find them.`}><Button look="plain" icon={FolderOpen} onClick={() => setLost(!lost)}>{lost ? 'Close' : 'Show them'}</Button></Head>{lost && <ContentTable items={without} withPlace />}</Card>}
      {adding && <SubjectWindow at={at} close={() => setAdding(false)} />}
    </Sheet>
  );
}
