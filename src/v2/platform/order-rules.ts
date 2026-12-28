import { ACADEMIC_YEAR, computeFinancials, type FinancialDetails, type ProductBundle, type SelectedProduct } from '../../components/CreateOrder/types.ts';
import type { School } from './data';

export type Money = Omit<FinancialDetails, 'document' | 'documentPreviewUrl'> & { documentUrl?: string | null };
export type Order = { id: string; orderNumber: string; schoolId: string; adminId: string; schoolName: string; brand: string; academicYear: string; products: SelectedProduct[]; financial: Money; computed: ReturnType<typeof computeFinancials>; status: 'draft' | 'confirmed'; createdAt: string };
/** Numbers are kept as they are typed. */
export type OrderForm = { school: string; lines: { item: ProductBundle; qty: string; free: string }[]; orderType: string; category: string; paymentTerms: string; paymentDueDate: string; notes: string; documentName: string | null; documentUrl: string | null; itemDiscount: string; specialDiscount: string; advanceReceived: string };

export function orderForm(o?: Order): OrderForm {
  const f = o?.financial;
  return {
    school: o?.adminId ?? '', lines: (o?.products ?? []).map(({ qty, comp, ...item }) => ({ item, qty: `${qty}`, free: `${comp ?? 0}` })), orderType: f?.orderType ?? '', category: f?.category ?? '', paymentTerms: f?.paymentTerms ?? '', paymentDueDate: f?.paymentDueDate ?? '', notes: f?.notes ?? '',
    documentName: f?.documentName ?? null, documentUrl: f?.documentUrl ?? null, itemDiscount: `${f?.itemDiscount || ''}`, specialDiscount: `${f?.specialDiscount || ''}`, advanceReceived: `${f?.advanceReceived || ''}`,
  };
}
const products = (f: OrderForm): SelectedProduct[] => f.lines.map(({ item, qty, free }) => ({ ...item, qty: +qty, comp: +free }));
export const sums = (f: OrderForm) => computeFinancials(products(f), +f.itemDiscount, +f.specialDiscount, +f.advanceReceived);

type Wrong = Partial<Record<keyof OrderForm, string>>;
/** A draft only needs a school and something to sell: the server refuses it otherwise. */
export function orderMistakes(f: OrderForm, status: Order['status']): Wrong {
  const s = sums(f), all: Wrong = {
    school: f.school ? '' : 'Choose the school.', lines: !f.lines.length ? 'Choose at least one product.' : f.lines.some((l) => !+l.qty) ? 'Write how many of each.' : '',
    specialDiscount: +f.itemDiscount + +f.specialDiscount > s.subtotal ? 'The discounts are more than the price.' : '', advanceReceived: +f.advanceReceived > s.grandTotal ? 'More than the whole price.' : '',
    ...(status === 'confirmed' && { orderType: f.orderType ? '' : 'Choose the kind of order.', category: f.category ? '' : 'Choose one.', paymentDueDate: f.paymentDueDate ? '' : 'Choose the day.' }),
  };
  return Object.fromEntries(Object.entries(all).filter(([, text]) => text));
}

/** `old`: a school that is not in the list any more keeps the name it had in the order. */
export function orderBody(f: OrderForm, status: Order['status'], school?: School, old?: Order) {
  const { school: _, lines: __, itemDiscount, specialDiscount, advanceReceived, ...money } = f;
  return {
    ...(school ? { schoolId: school.schoolId || school.id, adminId: school.id, schoolName: school.schoolName || school.name, brand: school.isAsliPrepExclusive ? 'Asli Prep' : school.curriculumBoard || school.board || 'Standard' } : { schoolId: old?.schoolId, adminId: old?.adminId, schoolName: old?.schoolName, brand: old?.brand }),
    academicYear: old?.academicYear || ACADEMIC_YEAR, products: products(f), financial: { ...money, itemDiscount: +itemDiscount, specialDiscount: +specialDiscount, advanceReceived: +advanceReceived }, computed: sums(f), status,
  };
}
