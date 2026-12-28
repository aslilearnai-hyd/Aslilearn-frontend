import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Sheet } from '../frame/Frame';
import { Button, Card, Chip } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { plural } from '../lib/text';
import { useSave } from '../data/save';
import { useProducts, useSchools, type Product } from './data';
import '../shared/office.css';

const PATH = '/api/super-admin/product-categories';

function ProductWindow({ product, used, taken, close }: { product?: Product; used: number; taken: string[]; close: () => void }) {
  const [label, setLabel] = useState(product?.label ?? ''), [typed, setCode] = useState<string | null>(null), [about, setAbout] = useState(product?.description ?? ''), [tried, setTried] = useState(false);
  const plain = (t: string) => t.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_/, ''), code = typed ?? plain(label).replace(/_$/, '');
  const save = useSave<object>(product ? 'PUT' : 'POST', product ? `${PATH}/${product.id}` : PATH, [PATH]), gone = useSave<void>('DELETE', `${PATH}/${product?.id}`, [PATH]);
  const noName = label.trim() ? '' : 'Write the name.', noCode = product ? '' : code.length < 2 ? 'At least 2 letters or numbers.' : taken.includes(code) ? 'Another product has this code.' : '', off = product?.isActive === false;
  return (
    <Window open onOpenChange={close} title={product ? product.label : 'New product'} note={product ? `Code ${product.code}. It stays the same.` : 'A track of IIT books, beside Alpha, Beta, Gamma and Delta.'}
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={() => { setTried(true); if (!noName && !noCode) save.run({ label: label.trim(), description: about.trim(), ...(!product && { code }) }, product ? 'The product is saved' : 'The product is added', close); }}>{product ? 'Save' : 'Add the product'}</Button></>}>
      <div className="form-grid">
        <TextField label="Name" placeholder="For example: Sigma" value={label} error={tried ? noName : ''} onChange={(e) => setLabel(e.target.value)} />
        {!product && <TextField label="Code" help="It cannot be changed later." value={code} error={tried ? noCode : ''} onChange={(e) => setCode(plain(e.target.value))} />}
        <div className="whole"><TextField label="About it" placeholder="Not needed" value={about} onChange={(e) => setAbout(e.target.value)} /></div>
        {product && (off || !product.isBuiltIn) && <div className="card-actions">
          <Sure trigger={<Button look="plain" icon={Trash2}>Delete</Button>} title={`Delete ${product.label}?`} note={used ? `${plural(used, 'school')} ${used === 1 ? 'has' : 'have'} it now and would lose it. It is gone for good.` : 'No school has it. It is gone for good.'} yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The product is deleted', () => { done(); close(); })} />
        </div>}
      </div>
    </Window>
  );
}

export default function Products() {
  const { data, isError, refetch } = useProducts(true), schools = useSchools().data, [edit, setEdit] = useState<Product | 'new' | null>(null), used = (p: Product) => schools?.filter((s) => s.iitCategories?.includes(p.code)).length ?? 0;
  return (
    <Sheet note="Tracks of IIT books. A school gets them class by class." actions={<Button icon={Plus} onClick={() => setEdit('new')}>Add a product</Button>}>
      <Card>
        {!data ? (isError ? <Failed what="The products" onRetry={() => void refetch()} /> : <Loading rows={4} label="Loading the products" />) : (
          <DataTable<Product> label="Products" rows={data} rowKey={(p) => p.id} empty={<Empty picture="books" title="No products yet" text="Add the first track of books." />} columns={[
            { key: 'name', head: 'Product', sort: (p) => p.label, cell: (p) => <span className="person"><span><b>{p.label}</b><small>{p.description || `Code ${p.code}`}</small></span></span> },
            { key: 'kind', head: 'Kind', cell: (p) => (p.isActive === false ? <Chip tone="warn">Switched off</Chip> : p.isBuiltIn ? <Chip>Always there</Chip> : <Chip tone="ok">Your own</Chip>) },
            { key: 'schools', head: 'Schools', sort: used, cell: (p) => (schools ? plural(used(p), 'school') : '–') },
            { key: 'do', head: '', cell: (p) => <Button look="plain" small icon={Pencil} onClick={() => setEdit(p)}>Change</Button> },
          ]} />)}
      </Card>
      {edit && <ProductWindow product={edit === 'new' ? undefined : edit} used={edit === 'new' ? 0 : used(edit)} taken={(data ?? []).map((p) => p.code)} close={() => setEdit(null)} />}
    </Sheet>
  );
}
