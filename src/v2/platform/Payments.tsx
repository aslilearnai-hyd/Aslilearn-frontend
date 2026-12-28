import { useState } from 'react';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import { Link, useLocation, useSearch } from 'wouter';
import type { ProductBundle } from '@/components/CreateOrder/types';
import { formatInr } from '@/lib/individual-subscription';
import { useApi, useData } from '../data/api';
import { saveText } from '../data/download';
import { Sheet } from '../frame/Frame';
import { Button, buttonClass, Card, Chip, Head, Stats } from '../kit/basics';
import { DataTable } from '../kit/DataTable';
import { SearchBox, Segment, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { csv, plural, typedWords } from '../lib/text';
import { useSave } from '../data/save';
import type { Order } from './order-rules';
import { Billing, type Razorpay } from './School';
import { digits } from './school-rules';
import { dayWords } from '../lib/dates';
import '../shared/office.css';

const GOODS = '/api/super-admin/order-catalog';

function GoodsWindow({ item, close }: { item?: ProductBundle; close: () => void }) {
  const [name, setName] = useState(item?.name ?? ''), [about, setAbout] = useState(item?.classLabel ?? ''), [price, setPrice] = useState(item ? `${item.price}` : ''), [tried, setTried] = useState(false), at = `${GOODS}/${encodeURIComponent(item?.id ?? '')}`;
  const save = useSave<object>(item ? 'PUT' : 'POST', item ? at : GOODS, [GOODS]), gone = useSave<void>('DELETE', at, [GOODS]), fine = name.trim() && about.trim() && +price > 0;
  return (
    <Window open onOpenChange={close} title={item ? item.name : 'New product to sell'} note="Orders that are written already keep their price." footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={save.busy} onClick={() => { setTried(true); if (fine) save.run({ name: name.trim(), classLabel: about.trim(), price: +price }, 'The product is saved', close); }}>Save</Button></>}>
      <div className="form-grid">
        <TextField label="Name" placeholder="For example: Alpha, class 6" value={name} error={tried && !name.trim() ? 'Write the name.' : ''} onChange={(e) => setName(e.target.value)} /><TextField label="What is in it" placeholder="For example: books for 4 subjects" value={about} error={tried && !about.trim() ? 'Write what is in it.' : ''} onChange={(e) => setAbout(e.target.value)} />
        <TextField label="Price in rupees" inputMode="numeric" value={price} error={tried && !+price ? 'Write the price.' : ''} onChange={(e) => setPrice(digits(e.target.value, 7))} />
        {item && <div className="card-actions"><Sure trigger={<Button look="quiet" icon={Trash2}>Delete</Button>} title={`Delete ${item.name}?`} note="It cannot be put in new orders any more." yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The product is deleted', () => { done(); close(); })} /></div>}
      </div>
    </Window>
  );
}

function Orders() {
  const orders = useData<Order[]>('/api/super-admin/orders'), goods = useData<ProductBundle[]>(GOODS), [which, setWhich] = useState<'all' | Order['status']>('all'), [edit, setEdit] = useState<ProductBundle | 'new' | null>(null), all = orders.data ?? [], firm = all.filter((o) => o.status === 'confirmed'), sum = (of: (o: Order) => number) => formatInr(firm.reduce((n, o) => n + of(o), 0));
  return <>
    {all.length > 0 && <Stats items={[{ value: `${firm.length}`, title: 'Orders', note: all.length > firm.length ? `and ${plural(all.length - firm.length, 'draft')}` : 'No drafts', picture: 'paper' }, { value: sum((o) => o.computed.grandTotal), title: 'Whole price', note: 'With GST', picture: 'certificate' }, { value: sum((o) => o.computed.balance), title: 'Still to pay', note: 'After what was paid already', picture: 'clock' }]} />}
    <Card><Head title="Orders of schools"><Link href="/super-admin/orders/new" className={buttonClass()}><Plus aria-hidden="true" />New order</Link></Head>
      {!orders.data ? (orders.isError ? <Failed what="The orders" onRetry={() => void orders.refetch()} /> : <Loading rows={5} label="Loading the orders" />) : <>
        {all.length > firm.length && <div className="find-line"><Segment label="Which orders" options={[{ value: 'all', label: 'All' }, { value: 'confirmed', label: 'Confirmed' }, { value: 'draft', label: 'Drafts' }]} value={which} onChange={setWhich} /></div>}
        <DataTable<Order> key={which} label="Orders" rows={all.filter((o) => which === 'all' || o.status === which)} rowKey={(o) => o.id} empty={<Empty picture="paper" title="No orders yet" text="Write the first one: a school, its products and how it pays." />} columns={[
          { key: 'school', head: 'Order', sort: (o) => o.schoolName, cell: (o) => <Link href={`/super-admin/orders/${o.id}`} className="person"><span><b>{o.schoolName}</b><small>{o.orderNumber}</small></span></Link> }, { key: 'day', head: 'Day', wideOnly: true, sort: (o) => o.createdAt, cell: (o) => dayWords(o.createdAt, '–') },
          { key: 'state', head: 'State', sort: (o) => o.status, cell: (o) => (o.status === 'draft' ? <Chip tone="warn">Draft</Chip> : <Chip tone="ok">Confirmed</Chip>) }, { key: 'price', head: 'Price', sort: (o) => o.computed.grandTotal, cell: (o) => formatInr(o.computed.grandTotal) }, { key: 'rest', head: 'Still to pay', sort: (o) => o.computed.balance, cell: (o) => formatInr(o.computed.balance) }, { key: 'due', head: 'Until', wideOnly: true, sort: (o) => o.financial.paymentDueDate, cell: (o) => dayWords(o.financial.paymentDueDate, '–') },
        ]} />{all.length >= 200 && <p className="soft found">These are the newest {all.length} orders. The sums above count only them.</p>}</>}
    </Card>
    <Card><Head title="Products to sell" note="What can be put in an order."><Button look="plain" icon={Plus} onClick={() => setEdit('new')}>Add one</Button></Head>
      {!goods.data ? (goods.isError ? <Failed what="The products" onRetry={() => void goods.refetch()} /> : <Loading label="Loading the products" />) : <DataTable<ProductBundle> label="Products to sell" rows={goods.data} rowKey={(g) => g.id} step={10} empty={<Empty picture="books" title="Nothing to sell yet" text="Add the first product with its price." />} columns={[
        { key: 'name', head: 'Product', sort: (g) => g.name, cell: (g) => <span className="person"><span><b>{g.name}</b><small>{g.classLabel}</small></span></span> }, { key: 'price', head: 'Price', sort: (g) => g.price, cell: (g) => formatInr(g.price) }, { key: 'do', head: '', cell: (g) => <Button look="plain" small icon={Pencil} onClick={() => setEdit(g)}>Change</Button> }]} />}
    </Card>
    {edit && <GoodsWindow item={edit === 'new' ? undefined : edit} close={() => setEdit(null)} />}
  </>;
}

type Paid = { id: string; name: string; email: string; role: string; schoolName: string; classNumber: string; isSchoolManaged: boolean; paidAt: string | null; amountInr: number; method: string; source: string; reference: string; packageLabel: string; period: string; validUntil: string | null };
type Ledger = { summary: { count: number; revenueInr: number; schoolPayments: number; individualPayments: number; onlinePayments: number; offlinePayments: number }; payments: Paid[] };
function People() {
  const { data, isError, refetch } = useApi<Ledger>('/api/super-admin/subscription-payments'), [typed, setTyped] = useState('');
  if (!data) return <Card>{isError ? <Failed what="The payments" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the payments" />}</Card>;
  const { summary: s, payments } = data, words = typedWords(typed), list = payments.filter((p) => words.every((w) => `${p.name} ${p.email} ${p.schoolName} ${p.reference}`.toLowerCase().includes(w)));
  const file = () => saveText(csv([['Day', 'Name', 'Email', 'School', 'Class', 'Plan', 'Rupees', 'Way', 'Number', 'Until'], ...list.map((p) => [dayWords(p.paidAt, '–'), p.name, p.email, p.schoolName, p.classNumber, p.packageLabel, p.amountInr, p.method, p.reference, dayWords(p.validUntil, '–')])]), 'payments.csv');
  return <>
    <Stats items={[{ value: formatInr(s.revenueInr), title: 'Paid in all', note: plural(s.count, 'payment'), picture: 'certificate' }, { value: `${s.individualPayments}`, title: 'Without a school', note: 'They signed up by themselves', picture: 'people' }, { value: `${s.schoolPayments}`, title: 'From students of schools', note: 'Where students pay themselves', picture: 'learn' }, { value: `${s.onlinePayments}`, title: 'Through the app', note: `${s.offlinePayments} came another way`, picture: 'paper' }]} />
    <Card><Head title="Payments of students and teachers">{list.length > 0 && <Button look="plain" icon={Download} onClick={file}>Excel</Button>}</Head>
      {payments.length > 0 && <div className="find-line"><SearchBox label="Name, email, school or number" value={typed} onChange={setTyped} /></div>}
      <DataTable<Paid> label="Payments" rows={list} rowKey={(p) => p.id} empty={<Empty picture="certificate" title={typed ? 'No payment fits' : 'No payments yet'} text={typed ? 'Try other words.' : 'Every plan that is paid shows here.'} />} columns={[
        { key: 'who', head: 'Who', sort: (p) => p.name, cell: (p) => <span className="person"><span><b>{p.name}</b><small>{p.email}</small></span></span> }, { key: 'day', head: 'Day', sort: (p) => p.paidAt, cell: (p) => dayWords(p.paidAt, '–') }, { key: 'plan', head: 'Plan', wideOnly: true, cell: (p) => [p.packageLabel, p.period].filter((v, i, a) => v && a.indexOf(v) === i).join(', ') || '–' },
        { key: 'sum', head: 'Amount', sort: (p) => p.amountInr, cell: (p) => <b>{formatInr(p.amountInr)}</b> }, { key: 'way', head: 'Way', wideOnly: true, sort: (p) => p.method, cell: (p) => p.method || '–' }, { key: 'number', head: 'Number', wideOnly: true, cell: (p) => <span className="break">{p.reference || '–'}</span> }, { key: 'until', head: 'Until', sort: (p) => p.validUntil, cell: (p) => dayWords(p.validUntil, '–') }]} />
    </Card>
  </>;
}

const PRICES = { Students: [['studentBoardMonth', 'Boards, a month', ''], ['studentBoardYear', 'Boards, a year', '12 months'], ['studentIitMonth', 'IIT, a month', ''], ['studentIitYear', 'IIT, a year', '12 months'], ['studentBothMonth', 'Both, a month', 'Boards and IIT together'], ['studentBothYear', 'Both, a year', '12 months'], ['studentYearlyDiscountPercent', 'Percent off for a whole year', '']], Teachers: [['teacherBoardMonth', 'Boards, a month', ''], ['teacherBoardYear', 'Boards, a year', '12 months'], ['teacherIitYear', 'IIT, a year', ''], ['teacherBothYear', 'Both, a year', 'IIT and 12 months of boards'], ['teacherYearlyDiscountPercent', 'Percent off for a whole year', '']] } as const;
type Cost = { amountInr: number; listPriceInr: number; discountPercent: number } | null;
type Rates = { rates: Record<string, number | string | null>; preview: Record<'student' | 'teacher', Record<'board' | 'iit' | 'both', { month: Cost; year: Cost }>> };
const cost = (c: Cost) => (c ? formatInr(c.amountInr) + (c.discountPercent > 0 ? ` (${c.discountPercent}% off)` : '') : '–');
function PriceForm({ data }: { data: Rates }) {
  const [f, setForm] = useState<Record<string, string>>(() => Object.fromEntries(Object.values(PRICES).flat().map(([k]) => [k, data.rates[k] == null ? '' : `${data.rates[k]}`]))), [tried, setTried] = useState(false), save = useSave<object>('PUT', '/api/super-admin/individual-plan-rates', ['/api/super-admin/individual-plan-rates']);
  const wrong = ([k, , auto]: readonly [string, string, string]) => (/Percent/.test(k) ? (+f[k] > 90 ? 'At most 90.' : '') : !auto && !+f[k] ? 'Write the price.' : ''), rows = Object.entries(PRICES), bad = rows.some(([, l]) => l.some((x) => wrong(x)));
  return <>
    {rows.map(([who, list]) => <Card key={who}><Head title={who} note="In rupees. An empty field is counted by itself." /><div className="form-grid">{list.map((x) => <TextField key={x[0]} label={x[1]} inputMode="numeric" placeholder={x[2] && `By itself: ${x[2]}`} value={f[x[0]]} error={tried ? wrong(x) : ''} onChange={(e) => setForm({ ...f, [x[0]]: digits(e.target.value, /Percent/.test(x[0]) ? 2 : 6) })} />)}</div></Card>)}
    <Card><Head title="What they pay now" note="With the prices that are saved." />
      <DataTable label="Prices now" rows={(['student', 'teacher'] as const).flatMap((role) => (['board', 'iit', 'both'] as const).map((kind) => ({ role, kind, ...data.preview[role][kind] })))} rowKey={(r) => r.role + r.kind} empty={null} columns={[{ key: 'plan', head: 'Plan', cell: (r) => <b>{r.role === 'student' ? 'Student' : 'Teacher'}, {{ board: 'boards', iit: 'IIT', both: 'both' }[r.kind]}</b> }, { key: 'm', head: 'A month', cell: (r) => cost(r.month) }, { key: 'y', head: 'A year', cell: (r) => cost(r.year) }]} />
      <div className="card-actions"><Button busy={save.busy} onClick={() => { setTried(true); if (!bad) save.run(Object.fromEntries(Object.entries(f).map(([k, v]) => [k, v === '' ? (/Percent/.test(k) ? 0 : null) : +v])), 'The prices are saved. New payments use them at once.'); }}>Save the prices</Button></div>
    </Card>
  </>;
}
function Prices() { const { data, isError, refetch, dataUpdatedAt } = useApi<Rates>('/api/super-admin/individual-plan-rates', { refetchOnWindowFocus: false }); return data ? <PriceForm key={dataUpdatedAt} data={data} /> : <Card>{isError ? <Failed what="The prices" onRetry={() => void refetch()} /> : <Loading rows={6} label="Loading the prices" />}</Card>; }
function Online() { const { data, isError, refetch } = useData<Razorpay>('/api/super-admin/subscriptions'); return data ? <Billing billing={data} note="The last 50, straight from Razorpay." /> : <Card>{isError ? <Failed what="Razorpay" onRetry={() => void refetch()} /> : <Loading rows={5} label="Asking Razorpay" />}</Card>; }

const PARTS = { orders: ['Orders', Orders], people: ['Students and teachers', People], prices: ['Prices', Prices], online: ['Razorpay', Online] } as const;
export default function Payments() {
  const show = new URLSearchParams(useSearch()).get('show'), here = show && show in PARTS ? show as keyof typeof PARTS : 'orders', [, go] = useLocation(), Part = PARTS[here][1];
  return <Sheet note="What schools order, and what students and teachers pay."><Segment label="What to show" options={Object.entries(PARTS).map(([value, [label]]) => ({ value: value as keyof typeof PARTS, label }))} value={here} onChange={(v) => go(`/super-admin/subscriptions${v === 'orders' ? '' : `?show=${v}`}`, { replace: true })} /><Part /></Sheet>;
}
