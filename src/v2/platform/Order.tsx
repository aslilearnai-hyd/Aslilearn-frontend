import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useLocation, useParams } from 'wouter';
import { CATEGORY_OPTIONS, GST_RATE, ORDER_TYPE_OPTIONS, type ProductBundle } from '@/components/CreateOrder/types';
import { formatInr } from '@/lib/individual-subscription';
import { useData, type ApiError } from '../data/api';
import { uploadFile } from '../data/upload';
import { Sheet } from '../frame/Frame';
import { Button, Card, Head, IconButton } from '../kit/basics';
import { DateField } from '../kit/DateField';
import { Segment, TextArea, TextField } from '../kit/Field';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { Sure } from '../kit/Sure';
import { Upload } from '../kit/Upload';
import { Facts } from '../shared/Facts';
import { fileUrl } from '../shared/files';
import { useSave } from '../data/save';
import { isActive, nameOf, useSchools } from './data';
import { orderBody, orderForm, orderMistakes, sums, type Order, type OrderForm } from './order-rules';
import { digits } from './school-rules';
import '../shared/office.css';

const PATH = '/api/super-admin/orders', LIST = '/super-admin/subscriptions', same = (list: readonly string[]) => list.map((value) => ({ value, label: value }));

function Form({ order, goods }: { order?: Order; goods: ProductBundle[] }) {
  const [f, setForm] = useState<OrderForm>(() => orderForm(order)), [tried, setTried] = useState<Order['status'] | null>(null), [file, setFile] = useState({ busy: false, wrong: '' }), [, go] = useLocation(), schools = (useSchools().data ?? []).filter((s) => isActive(s) || s.id === f.school);
  const save = useSave<ReturnType<typeof orderBody>>(order ? 'PUT' : 'POST', order ? `${PATH}/${order.id}` : PATH, [PATH]), draft = useSave<ReturnType<typeof orderBody>>(order ? 'PUT' : 'POST', order ? `${PATH}/${order.id}` : `${PATH}/draft`, [PATH]), gone = useSave<void>('DELETE', `${PATH}/${order?.id}`, [PATH]);
  const wrong = tried ? orderMistakes(f, tried) : {}, set = (part: Partial<OrderForm>) => setForm((old) => ({ ...old, ...part })), total = sums(f), school = schools.find((s) => s.id === f.school);
  const line = (i: number, part: Partial<OrderForm['lines'][number]>) => set({ lines: f.lines.map((l, k) => (k === i ? { ...l, ...part } : l)) }), money = (name: 'itemDiscount' | 'specialDiscount' | 'advanceReceived') => ({ inputMode: 'numeric' as const, placeholder: '0', value: f[name], error: wrong[name], onChange: (e: { target: { value: string } }) => set({ [name]: digits(e.target.value, 9) }) });
  const send = (status: Order['status']) => { setTried(status); if (!Object.keys(orderMistakes(f, status)).length) (status === 'draft' ? draft : save).run(orderBody(f, status, school, order), status === 'draft' ? 'The draft is saved' : 'The order is saved', () => go(LIST)); };
  const add = ([one]: File[]) => { setFile({ busy: true, wrong: '' }); void uploadFile(one, () => {}, new AbortController().signal, { path: `${PATH}/documents`, field: 'document' }).then((documentUrl) => { set({ documentUrl, documentName: one.name }); setFile({ busy: false, wrong: '' }); }, (e: Error) => setFile({ busy: false, wrong: e.message })); };
  return (
    <div className="long-form">
      <Card><Head title="School and products" /><div className="form-grid">
        <Select label="School" options={schools.map((s) => ({ value: s.id, label: nameOf(s) }))} value={f.school} error={wrong.school} onChange={(s) => set({ school: s })} />
        <Select label="Add a product" options={goods.filter((g) => !f.lines.some((l) => l.item.id === g.id)).map((g) => ({ value: g.id, label: `${g.name}, ${formatInr(g.price)}`, note: g.classLabel }))} value="" error={wrong.lines} placeholder={f.lines.length ? 'Choose one more' : 'Choose'} onChange={(id) => set({ lines: [...f.lines, { item: goods.find((g) => g.id === id)!, qty: '1', free: '0' }] })} />
        {f.lines.length > 0 && <ul className="whole lines">{f.lines.map((l, i) => <li key={l.item.id}><div><b>{l.item.name}</b><small className="soft">{l.item.classLabel}, {formatInr(l.item.price)} each</small></div>
          <TextField label="How many" inputMode="numeric" value={l.qty} onChange={(e) => line(i, { qty: digits(e.target.value, 5) })} /><TextField label="Free on top" inputMode="numeric" value={l.free} onChange={(e) => line(i, { free: digits(e.target.value, 5) })} /><b className="line-sum">{formatInr(l.item.price * +l.qty)}</b><IconButton icon={Trash2} label={`Take out ${l.item.name}`} onClick={() => set({ lines: f.lines.filter((_, k) => k !== i) })} /></li>)}</ul>}
      </div></Card>
      <Card><Head title="Payment" /><div className="form-grid">
        <div className="whole two-fields"><Segment showLabel label="Kind of order" options={same(ORDER_TYPE_OPTIONS)} value={f.orderType} onChange={(orderType) => set({ orderType })} /><Segment showLabel label="How much of the school" options={[{ value: CATEGORY_OPTIONS[0], label: 'All classes' }, { value: CATEGORY_OPTIONS[1], label: 'A part' }]} value={f.category} onChange={(category) => set({ category })} /></div>
        {(wrong.orderType || wrong.category) && <p className="problem" role="alert">Choose the kind of order, and how much of the school it is for.</p>}
        <TextField label="Discount on the products" {...money('itemDiscount')} /><TextField label="Special discount" {...money('specialDiscount')} /><TextField label="Paid already" {...money('advanceReceived')} />
        <DateField label="To be paid until" value={f.paymentDueDate} error={wrong.paymentDueDate} onChange={(paymentDueDate) => set({ paymentDueDate })} /><TextField label="Agreed about paying" placeholder="For example: in 30 days" value={f.paymentTerms} onChange={(e) => set({ paymentTerms: e.target.value })} />
        <div className="whole"><TextArea label="Note" rows={2} value={f.notes} onChange={(e) => set({ notes: e.target.value })} /></div>
        <div className="whole"><Upload label="The order on paper" hint={file.busy ? 'Sending' : f.documentUrl ? 'Another file' : 'Choose a file'} locked={file.busy} accept={['.pdf', '.jpg', '.jpeg', '.png', '.webp']} words="PDF or photo" maxMb={10} items={[]} error={file.wrong} onAdd={add} onRemove={() => {}} onError={(w) => setFile({ busy: false, wrong: w })} />
          {f.documentUrl && <p><a href={fileUrl(f.documentUrl)} target="_blank" rel="noreferrer">{f.documentName || 'Open the file'}</a> <Button look="quiet" small onClick={() => set({ documentUrl: null, documentName: null })}>Take it out</Button></p>}</div>
      </div></Card>
      <Card><Head title="Together" /><Facts items={[['Products', formatInr(total.subtotal)], ['Discounts', +f.itemDiscount + +f.specialDiscount ? `− ${formatInr(+f.itemDiscount + +f.specialDiscount)}` : ''], [`GST ${GST_RATE * 100}%`, formatInr(total.gst)], ['Whole price', formatInr(total.grandTotal)], ['Paid already', +f.advanceReceived ? `− ${formatInr(+f.advanceReceived)}` : ''], ['Still to pay', formatInr(total.balance)]]} />
        {tried && Object.keys(wrong).length > 0 && <p className="problem" role="alert">Something is missing above: {Object.values(wrong)[0]}</p>}
        <div className="card-actions"><Button busy={save.busy} onClick={() => send('confirmed')}>{order?.status === 'confirmed' ? 'Save' : 'Confirm the order'}</Button>{order?.status !== 'confirmed' && <Button look="plain" busy={draft.busy} onClick={() => send('draft')}>Save as a draft</Button>}
          {order && <Sure trigger={<Button look="quiet" icon={Trash2}>Delete</Button>} title={`Delete ${order.orderNumber}?`} note={`The order of ${order.schoolName} is gone for good.`} yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'The order is deleted', () => { done(); go(LIST); })} />}</div>
      </Card>
    </div>
  );
}

export default function OrderPage() {
  const { id } = useParams<{ id?: string }>(), one = useData<Order>(`${PATH}/${id}`, { enabled: Boolean(id), retry: false }), goods = useData<ProductBundle[]>('/api/super-admin/order-catalog'), order = one.data;
  return (
    <Sheet back={[LIST, 'All orders']} title={order ? `Order ${order.orderNumber}` : id ? 'Order' : 'New order'} note={order ? `${order.schoolName}, ${order.academicYear}` : id ? undefined : 'What a school buys, and how it pays.'}>
      {(one.error as ApiError | null)?.status === 404 ? <Card><Empty picture="certificate" title="This order is not here" text="Look for it in the list of orders." /></Card> : (id && !order) || !goods.data ? <Card>{one.isError || goods.isError ? <Failed what="The order" onRetry={() => { void one.refetch(); void goods.refetch(); }} /> : <Loading rows={6} label="Loading the order" />}</Card> : <Form key={id ?? ''} order={order} goods={goods.data} />}
    </Sheet>
  );
}
