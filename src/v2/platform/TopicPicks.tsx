import { useEffect } from 'react';
import { useData } from '../data/api';
import { Select } from '../kit/Select';
import { choicesAt, choose, type Step, type TopicPlace, type TopicTree } from './topic-rules';

export const TOPICS = '/api/super-admin/ai-tool-topics';
type Hierarchy = { boards?: string[]; productCategories: { code: string; label: string }[]; tree: TopicTree | null; shares?: unknown[] };

/** The boards, products and chapters of the AI tools. The tree comes when board and product are known. */
export function useTopics(at: Pick<TopicPlace, 'board' | 'product'>) {
  const boards = useData<Hierarchy>(`${TOPICS}/hierarchy`), one = useData<Hierarchy>(`${TOPICS}/hierarchy?${new URLSearchParams({ board: at.board, productCategory: at.product })}`, { enabled: Boolean(at.board) });
  return { boards: boards.data?.boards ?? [], products: one.data?.productCategories ?? [], tree: one.data?.tree, one, ready: boards.isSuccess, failed: boards.isError || one.isError, retry: () => { void boards.refetch(); if (at.board) void one.refetch(); } };
}
const words = (list: string[]) => list.map((value) => ({ value, label: value }));

/** Board, product, class, subject, chapter and part: every choice shows only what is inside the one before. `to`: the last step. */
export function TopicPicks({ at, onChange, wrong = {}, to = 'part', anyClass }: { at: TopicPlace; onChange: (at: TopicPlace) => void; wrong?: Partial<Record<Step, string>>; to?: 'subject' | 'topic' | 'part'; /** For a filter: a step may stay open. */ anyClass?: boolean }) {
  const { boards, products, tree, one } = useTopics(at), lists = choicesAt(tree, at), set = (step: Step) => (value: string) => onChange(choose(at, step, value)), any = (label: string) => (anyClass ? [{ value: '', label }] : []);
  useEffect(() => { if (!at.board && boards.length) onChange({ ...at, board: boards.includes('CBSE') ? 'CBSE' : boards[0] }); }, [boards.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return <>
    <Select label="Board" options={words(boards)} value={at.board} error={wrong.board} onChange={set('board')} />
    {products.length > 1 && <Select label="Product" options={products.map((p) => ({ value: p.code, label: p.code ? p.label : 'No product' }))} value={at.product} onChange={set('product')} />}
    <Select label="Class" placeholder={one.isLoading ? 'Loading' : 'Choose'} options={[...any('All classes'), ...words(lists.classes)]} value={at.cls} error={wrong.cls} onChange={set('cls')} />
    <Select label="Subject" disabled={!at.cls} placeholder={at.cls ? 'Choose' : 'First choose a class'} options={[...any('All subjects'), ...words(lists.subjects)]} value={at.subject} error={wrong.subject} onChange={set('subject')} />
    {to !== 'subject' && <Select label="Chapter" disabled={!at.subject} placeholder={at.subject ? 'Choose' : 'First choose a subject'} options={[...any('All chapters'), ...words(lists.topics)]} value={at.topic} error={wrong.topic} onChange={set('topic')} />}
    {to === 'part' && <Select label="Part of the chapter" disabled={!at.topic} options={[{ value: '', label: anyClass ? 'All parts' : 'Whole chapter' }, ...words(lists.parts)]} value={at.part} onChange={set('part')} />}
  </>;
}
