import { useState } from 'react';
import { Pencil, Plus, Power, Trash2 } from 'lucide-react';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { Segment, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { plural } from '../lib/text';
import { useSave } from '../data/save';
import { HUB, useBoards, useSchools, type BoardRow } from './data';
import '../shared/office.css';

const PATH = '/api/super-admin/boards', KIND = { curriculum: 'Curriculum', state: 'State', iit: 'IIT' } as const;
const at = (b: { code: string }) => `${PATH}/${encodeURIComponent(b.code)}`;

function BoardWindow({ board, taken, close }: { board?: BoardRow; taken: string[]; close: () => void }) {
  const [code, setCode] = useState(''), [name, setName] = useState(board?.name ?? ''), [about, setAbout] = useState(board?.description ?? ''), [kind, setKind] = useState(board?.kind ?? 'curriculum'), [product, setProduct] = useState(board?.product ?? ''), [tried, setTried] = useState(false);
  const save = useSave<object>(board ? 'PUT' : 'POST', board ? at(board) : PATH, [PATH]), change = useSave<{ isActive: boolean }>('PUT', at(board ?? { code: '' }), [PATH]), gone = useSave<void>('DELETE', at(board ?? { code: '' }), [PATH]);
  const noCode = board ? '' : !/^[A-Z][A-Z0-9_/.-]{1,47}$/.test(code) ? 'Start with a letter. At least 2 letters or numbers.' : taken.includes(code) ? 'Another board has this code.' : '', noName = name.trim() ? '' : 'Write the name.', on = board?.isActive !== false;
  return (
    <Window open onOpenChange={close} title={board ? board.name : 'New board'} note={board ? `Code ${board.code}. It stays the same.` : 'Schools, subjects and content belong to a board.'}
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={() => { setTried(true); if (!noCode && !noName) save.run({ ...(!board && { code }), name: name.trim(), description: about.trim(), kind, product }, board ? 'The board is saved' : 'The board is added', close); }}>{board ? 'Save' : 'Add the board'}</Button></>}>
      <div className="form-grid">
        <TextField label="Name" value={name} error={tried ? noName : ''} onChange={(e) => setName(e.target.value)} />
        {!board && <TextField label="Code" placeholder="For example: TELANGANA" help="Short, in capital letters. It cannot be changed later." value={code} error={tried ? noCode : ''} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s+/g, '_'))} />}
        <div className="whole"><Segment showLabel label="Kind" options={Object.entries(KIND).map(([value, label]) => ({ value: value as keyof typeof KIND, label }))} value={kind} onChange={(k) => { setKind(k); setProduct(k === 'iit' ? 'IIT' : ''); }} /></div>
        <label className="check whole"><input type="checkbox" checked={product === 'IIT'} onChange={(e) => setProduct(e.target.checked ? 'IIT' : '')} />Belongs to the IIT product</label>
        <div className="whole"><TextField label="About it" placeholder="Not needed" value={about} onChange={(e) => setAbout(e.target.value)} /></div>
        {board && board.code !== HUB && <div className="card-actions">
          <Button look="plain" icon={Power} busy={change.busy} onClick={() => change.run({ isActive: !on }, on ? 'The board is switched off' : 'The board is active again', close)}>{on ? 'Switch off' : 'Switch on again'}</Button>
          <Sure trigger={<Button look="quiet" icon={Trash2}>Delete</Button>} title={`Delete ${board.name}?`} note="It is gone for good. This works only when no school, subject, content or exam belongs to it." yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The board is deleted', () => { done(); close(); })} />
        </div>}
      </div>
    </Window>
  );
}

export default function Boards() {
  const { data, isError, refetch } = useBoards(), schools = useSchools().data, [which, setWhich] = useState<'on' | 'off'>('on'), [edit, setEdit] = useState<BoardRow | 'new' | null>(null);
  const list = data ?? [], off = list.filter((b) => b.isActive === false), shown = which === 'on' ? list.filter((b) => b.isActive !== false) : off;
  const users = (b: BoardRow) => schools?.filter((s) => (b.code === HUB ? s.isAsliPrepExclusive || s.board === HUB : s.curriculumBoard === b.code || s.board === b.code)).length;
  return (
    <Sheet note="What schools teach by. Subjects, content and exams belong to a board." actions={<Button icon={Plus} onClick={() => setEdit('new')}>Add a board</Button>}>
      <Card>
        {!data ? (isError ? <Failed what="The boards" onRetry={() => void refetch()} /> : <Loading rows={5} label="Loading the boards" />) : <>
          {(off.length > 0 || which === 'off') && <div className="find-line"><Segment label="Which boards" options={[{ value: 'on', label: 'Active' }, { value: 'off', label: 'Switched off' }]} value={which} onChange={setWhich} /></div>}
          <DataTable<BoardRow> key={which} label="Boards" rows={shown} rowKey={(b) => b.code} empty={<Empty picture="books" title="No boards here" text={which === 'on' ? 'Add the first one, for example CBSE.' : 'A board you switch off waits here.'} />} columns={[
            { key: 'name', head: 'Board', sort: (b) => b.name, cell: (b) => <span className="person"><span><b>{b.name}</b><small>{b.description || b.code}</small></span></span> },
            { key: 'code', head: 'Code', wideOnly: true, sort: (b) => b.code, cell: (b) => b.code },
            { key: 'kind', head: 'Kind', sort: (b) => b.kind, cell: (b) => <>{KIND[b.kind ?? 'curriculum']} {b.product && b.kind !== 'iit' && <Chip>{b.product}</Chip>}</> },
            { key: 'schools', head: 'Schools', sort: users, cell: (b) => (schools ? plural(users(b) ?? 0, 'school') : '–') },
            { key: 'do', head: '', cell: (b) => <Button look="plain" small icon={Pencil} onClick={() => setEdit(b)}>Change</Button> },
          ]} />
        </>}
      </Card>
      {edit && <BoardWindow board={edit === 'new' ? undefined : edit} taken={list.map((b) => b.code)} close={() => setEdit(null)} />}
    </Sheet>
  );
}
