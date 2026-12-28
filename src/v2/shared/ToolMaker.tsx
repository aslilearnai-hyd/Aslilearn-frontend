import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Copy, Download, RefreshCw, Share2, Sparkles } from 'lucide-react';
import { Link, useSearch } from 'wouter';
import { dedupeSubjectOptions } from '@/hooks/use-curriculum-cascade';
import { toast } from '@/hooks/use-toast';
import { resolveAiToolStudentEmptyMessage } from '@/lib/ai-tool-generate';
import { collapseSchoolBoardScienceSubjects, filterSubjectsForAiTool, filterSubjectsForIitBoard, isIitAiToolBoard } from '@/lib/ai-tool-subject-rules';
import { dedupeChapterWiseLabels, sortChapterWiseLabels } from '@/lib/curriculum-chapter-sort';
import { exportMathText } from '@/lib/export-math';
import { formatIitCategoryLabel } from '@/lib/products';
import { normalizeSubjectDisplayKey } from '@/lib/subject-names';
import { aiToolBoardLabel, getAiToolBoardOptions, getDefaultAiToolBoard, mapGradeLevelForIitBoard, parseAiToolClassNumber, resolveCurriculumBoardForAiTools, resolveIsAsliPrepExclusive, resolveSchoolIitCategories, shouldShowIitTrackField } from '@/lib/school-program';
import { api, useOnce, ApiError, useData } from '../data/api';
import { useUser } from '../data/session';
import { Button, buttonClass, Card, Head } from '../kit/basics';
import { Pop } from '../kit/Overlay';
import { Select } from '../kit/Select';
import { Empty, Failed, Loading } from '../kit/States';
import { csv } from '../lib/text';
import { readAnswer, type Sent } from './answer';
import { copyText } from './copy';
import { AnswerView } from './AnswerView';
import type { Answer } from './answer-parts';
import type { Tool } from './student-tools';
import { body, byReady, EMPTY, findIn, missing, WHOLE, type Form } from './tool-form';
import { TrialLeft } from './TrialLeft';
import './tool-maker.css';

const choice = (values: string[]) => values.map((value) => ({ value, label: value }));
type Topics = { subjects?: string[]; topics?: string[]; subTopics?: string[] };
export type Making = {
  tool: Tool;
  /** Where it is asked for, and the page with all tools. */
  send: string; all: string;
  /** The class of the one who asks. Without it the class is chosen, `first` before anything else. */
  fixed?: string; first?: string;
  /** Only these subjects. Without it all of the class. */
  own?: string[];
  /** Says which chapters have a finished text: they stand first. */
  ready?: string;
  /** For a teacher: the answers are open, and the text can be shared and taken along in every form. */
  office?: boolean;
  advice: string; top?: ReactNode;
  /** One more way to go on with a result. */
  next?: (form: Form, made: Answer) => ReactNode;
};
/** The place for teachers wants the class as a number too, and has its own names for the classes of the IIT course. */
const ofClass = (f: Form) => { const gradeLevel = mapGradeLevelForIitBoard(f.board, f.grade); return { gradeLevel, classNumber: parseAiToolClassNumber(gradeLevel) }; };
/** The last result of each tool, so that Back does not lose it. A new page load forgets it: the server keeps no list of them. */
const made = new Map<string, { form: Form; sent: Sent; n: number }>();

/** Chapters and parts, as the school's books name them. */
function useTopics(form: Form, { tool, own, ready }: Making) {
  const ask = (more: Record<string, string>) => `/api/ai-generator/topic-taxonomy?${new URLSearchParams({ board: form.board, ...(form.track ? { productCategory: form.track } : {}), classLabel: form.grade, ...more, v: '8' })}`;
  const list = useData<Topics>(ask({}), { enabled: Boolean(form.grade) }), chapters = useData<Topics>(ask({ subject: form.subject }), { enabled: Boolean(form.grade && form.subject) }), parts = useData<Topics>(ask({ subject: form.subject, topicName: form.topic }), { enabled: Boolean(form.topic) });
  const subjects = useMemo(() => {
    const all = dedupeSubjectOptions(list.data?.subjects ?? []);
    if (isIitAiToolBoard(form.board)) return filterSubjectsForAiTool(tool.id, filterSubjectsForIitBoard(all));
    const here = collapseSchoolBoardScienceSubjects(form.board, all), mine = own && collapseSchoolBoardScienceSubjects(form.board, own).map(normalizeSubjectDisplayKey);
    return filterSubjectsForAiTool(tool.id, mine?.length ? here.filter((s) => mine.includes(normalizeSubjectDisplayKey(s))) : here);
  }, [list.data, tool.id, form.board, form.grade, own]);
  const done = useData<{ topics: string[] }>(`${ready}?${new URLSearchParams({ classNumber: form.grade.replace(/\D/g, ''), subject: form.subject, toolType: tool.id, board: form.board })}`,
    { enabled: Boolean(ready && form.grade && form.subject) });
  const topics = useMemo(() => dedupeChapterWiseLabels(sortChapterWiseLabels(chapters.data?.topics ?? [])), [chapters.data]);
  const inside = useMemo(() => [...new Set((parts.data?.subTopics ?? []).map((s) => s.trim()).filter(Boolean))], [parts.data]);
  return { subjects, topics, inside, done: done.data?.topics, loadingSubjects: list.isLoading, loadingTopics: chapters.isLoading, failed: list.isError || chapters.isError, retry: () => { if (list.isError) void list.refetch(); if (chapters.isError) void chapters.refetch(); } };
}

function Refused({ error, tool, all, onRetry }: { error: Error; tool: Tool; all: string; onRetry: () => void }) {
  const { status, code, message } = error instanceof ApiError ? error : { status: 0, code: undefined, message: '' };
  if (status === 402) return <Empty picture="clock" title="Your free trial has ended" text="Subscribe to go on using the AI tools."><Link href="/auth/subscribe" className={buttonClass()}>See the plan</Link></Empty>;
  if (code === 'TRIAL_TOOL_RESTRICTED') return <Empty picture="clock" title="Not part of your trial" text="Your trial has other AI tools."><Link href={all} className={buttonClass('plain')}>All AI tools</Link></Empty>;
  if (code === 'TRIAL_GENERATION_LIMIT') return <Empty picture="clock" title="Your free answers are used up" text="More come within a day. With a plan you need not wait."><Link href="/auth/subscribe" className={buttonClass()}>See plans</Link></Empty>;
  if (status === 429) return <Empty picture="clock" title="That was the last one for now" text={message} />;
  if (!status || (status >= 500 && !code)) return <Failed what={tool.name} onRetry={onRetry} />;
  const gap = resolveAiToolStudentEmptyMessage({ message, code }, tool.name).isContentGap;
  return gap ? <Empty picture="books" title="Nothing here for this chapter yet" text="Try another chapter, or the whole chapter in place of one part." /> : <Failed what={tool.name} onRetry={onRetry} />;
}

const fileName = (title: string, ending: string) => `${exportMathText(title).replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 80) || 'Answer'}.${ending}`;
/** The writer of files comes only when a file is wanted. */
const FILES = {
  word: async (made: Answer) => {
    const [{ Document, HeadingLevel, Packer, Paragraph }, { lines }, { save }] = await Promise.all([import('docx'), import('./answer-parts'), import('../data/download')]);
    const level = { title: HeadingLevel.TITLE, head: HeadingLevel.HEADING_2, text: undefined };
    const doc = new Document({ sections: [{ children: lines(made, exportMathText).map((l) => (
      new Paragraph({ text: l.text, heading: level[l.kind], spacing: { before: l.kind === 'head' ? 240 : 0, after: 100 } })
    )) }] });
    save(await Packer.toBlob(doc), fileName(made.title, 'docx'));
  },
  table: async (made: Answer) => {
    const [{ rows }, { saveText }] = await Promise.all([import('./answer-parts'), import('../data/download')]);
    saveText(csv(rows(made, exportMathText)), fileName(made.title, 'csv'));
  },
  text: async (made: Answer) => {
    const { save } = await import('../data/download');
    save(new Blob([await asText(made)], { type: 'text/plain;charset=utf-8' }), fileName(made.title, 'txt'));
  },
};
const asText = async (made: Answer) => {
  const { lines } = await import('./answer-parts');
  return lines(made, exportMathText).map((l) => (l.kind === 'head' ? `\n${l.text}` : l.text)).join('\n');
};

function Result({ tool, form, sent, n, busy, office, advice, next, onAgain }: Making & { form: Form; sent: Sent; n: number; busy: boolean; onAgain: () => void }) {
  const made = useMemo(() => readAnswer(tool.id, sent, form.topic), [tool.id, sent, form.topic]), top = useRef<HTMLHeadingElement>(null);
  const [saving, setSaving] = useState(false), [open, setOpen] = useState(false);
  useEffect(() => { top.current?.focus({ preventScroll: true }); top.current?.scrollIntoView({ block: 'start' }); }, [n]);
  const copy = async () => copyText(await asText(made));
  const share = async () => {
    const text = await asText(made);
    if (!navigator.share) return copy(); // most browsers on a computer cannot share
    await navigator.share({ title: exportMathText(made.title), text }).catch((e: Error) => { if (e.name !== 'AbortError') return copy(); });
  };
  const file = async (kind: keyof typeof FILES) => {
    setOpen(false); setSaving(true);
    await FILES[kind](made).catch(() => toast({ title: 'The file could not be made. Try again.', variant: 'destructive' }));
    setSaving(false);
  };
  return (
    <section className="made" aria-label="Result">
      <div className="made-top">
        <div><h2 ref={top} tabIndex={-1}>{exportMathText(made.title)}</h2><p className="soft">{[form.subject, form.topic, form.part !== WHOLE && form.part].filter(Boolean).join(', ')}</p></div>
        <div className="made-do">
          <Button look="plain" small icon={RefreshCw} busy={busy} onClick={onAgain}>Another one</Button>
          <Button look="plain" small icon={Copy} onClick={copy}>Copy</Button>
          {office ? <>
            <Button look="plain" small icon={Share2} onClick={share}>Share</Button>
            <Pop open={open} onOpenChange={setOpen} title="Download" trigger={<Button look="plain" small icon={Download} busy={saving}>Download</Button>}>
              <div className="made-files">
                <Button look="quiet" onClick={() => file('word')}>Word file</Button>
                <Button look="quiet" onClick={() => file('table')}>Table for Excel</Button>
                <Button look="quiet" onClick={() => file('text')}>Text file</Button>
              </div>
            </Pop>
          </> : <Button look="plain" small icon={Download} busy={saving} onClick={() => file('word')}>Word file</Button>}
          {next?.(form, made)}
        </div>
      </div>
      <AnswerView key={n} answer={made} subject={form.subject} test={tool.id === 'mock-test-builder'} solved={office} />
      <p className="soft made-note">{advice}</p>
    </section>
  );
}

/** Choose a class, a subject and a chapter; the server sends a finished text, or lets the AI write one. */
export function ToolMaker(props: Making) {
  const { tool, send, all, fixed, first, office, top } = props;
  const client = useQueryClient(), user = useUser(), search = useSearch(), asked = useMemo(() => new URLSearchParams(search), [search]);
  const iit = resolveIsAsliPrepExclusive(user), own = resolveCurriculumBoardForAiTools(user), boards = getAiToolBoardOptions(iit, own), tracks = resolveSchoolIitCategories(user);
  const fresh = (): Form => ({ ...EMPTY, board: getDefaultAiToolBoard(iit, own), grade: fixed || first || '' });
  const wanted = asked.get('subject'), kept = made.get(tool.id);
  const before = wanted || (asked.has('class') && kept?.form.grade !== first) ? undefined : kept;
  const [form, setForm] = useState<Form>(before?.form ?? fresh), [result, setResult] = useState(before);
  const classes = useData<{ name?: string; label?: string; id: string }[]>(`/api/curriculum/classes?v=4&board=${encodeURIComponent(form.board)}`, { enabled: !fixed });
  const { subjects, topics, inside, done, loadingSubjects, loadingTopics, failed, retry } = useTopics(form, props);
  const set = (change: Partial<Form>) => setForm((f) => ({ ...f, ...change }));

  // A link names its subject and chapter: choose them as soon as the lists are here. Once, so the student can change them.
  const [filled, setFilled] = useState(!wanted);
  useEffect(() => {
    if (filled || !subjects.length) return;
    const subject = findIn(subjects, wanted) || (subjects.length === 1 ? subjects[0] : '');
    if (!subject) { setFilled(true); return; }
    if (form.subject !== subject) { set({ subject }); return; }
    if (loadingTopics || (!topics.length && !failed)) return;
    set({ topic: findIn(topics, asked.get('topic')) });
    setFilled(true);
  }, [filled, subjects, topics, loadingTopics, failed, form.subject, wanted, asked]);
  useEffect(() => { const part = findIn(inside, asked.get('subTopic')); if (part && form.topic && form.topic === findIn(topics, asked.get('topic'))) set({ part }); }, [inside]); // eslint-disable-line react-hooks/exhaustive-deps -- only when the parts arrive

  const make = useMutation<Sent, Error, Form>({
    mutationFn: useOnce((f) => api<{ data: Sent }>(send, { method: 'POST', body: { ...body(tool, f, `${Date.now()}`), ...(office && ofClass(f)) } }).then((r) => r.data)),
    onSuccess: (sent, f) => { const next = { form: f, sent, n: (result?.n ?? 0) + 1 }; made.set(tool.id, next); setResult(next); },
    onSettled: () => { // the trial counts it, and the chapter has a text now
      void client.invalidateQueries({ queryKey: ['v2', 'session'] });
      if (props.ready) void client.invalidateQueries({ predicate: (q) => String(q.queryKey[1]).startsWith(props.ready!) });
    },
  });
  const need = missing(form), track = shouldShowIitTrackField(form.board, tracks), more = tool.more ?? [];
  const levels = [{ value: 'easy', label: 'Easy' }, { value: 'medium', label: 'Medium' }, { value: 'hard', label: 'Hard' }, ...(more.includes('mixed') ? [{ value: 'mixed', label: 'Mixed' }] : [])];
  return (
    <>
      <Card>
        {top}
        {failed && <Failed what="The chapters" onRetry={retry} />}
        <form className="maker" onSubmit={(e) => { e.preventDefault(); if (!need && !make.isPending) make.mutate(form); }}>
          {boards.length > 1 && <Select label="Course" options={boards.map((b) => ({ value: b, label: aiToolBoardLabel(b) }))} value={form.board} onChange={(board) => setForm({ ...fresh(), board, grade: form.grade })} />}
          {track && <Select label="Track" options={[{ value: 'all', label: 'All tracks' }, ...tracks.map((t) => ({ value: t, label: formatIitCategoryLabel(t) }))]} value={form.track || 'all'} onChange={(t) => set({ track: t === 'all' ? '' : t, subject: '', topic: '', part: WHOLE })} />}
          {!fixed && <Select label="Class" options={choice((classes.data ?? []).map((c) => c.name || c.label || c.id))} value={form.grade} onChange={(grade) => set({ grade, subject: '', topic: '', part: WHOLE })} />}
          <Select label="Subject" placeholder={loadingSubjects ? 'Loading' : 'Choose a subject'} disabled={!subjects.length} help={form.grade && !loadingSubjects && !failed && !subjects.length ? 'There are no chapters for your class here yet.' : undefined} options={choice(subjects)} value={form.subject} onChange={(subject) => set({ subject, topic: '', part: WHOLE })} />
          <Select label="Chapter" placeholder={loadingTopics ? 'Loading' : form.subject ? 'Choose a chapter' : 'First choose a subject'} disabled={!topics.length} options={byReady(topics, done)} value={form.topic} onChange={(topic) => set({ topic, part: WHOLE })} />
          <Select label="Part of the chapter" disabled={!form.topic} options={[{ value: WHOLE, label: 'Whole chapter' }, ...choice(inside)]} value={form.part} onChange={(part) => set({ part })} />
          {more.includes('count') && <Select label="Questions" options={choice(['10', '20', '30', '40', '50'])} value={form.count} onChange={(count) => set({ count })} />}
          {more.includes('time') && <Select label="Time" options={['15', '30', '45', '60', '90', '120', '180'].map((value) => ({ value, label: `${value} minutes` }))} value={form.time} onChange={(time) => set({ time })} />}
          {(more.includes('level') || more.includes('mixed')) && <Select label="How hard" options={levels} value={form.level} onChange={(level) => set({ level })} />}
          <div className="maker-go"><Button type="submit" icon={Sparkles} busy={make.isPending} disabled={Boolean(need)}>{result ? 'Make a new one' : 'Make it'}</Button>{need && <span className="soft">Choose {need} first.</span>}</div>
        </form>
      </Card>
      <TrialLeft of="generations" />
      {make.isPending ? <Card><Head title="On its way" note="This can take up to a minute." /><Loading rows={5} label={`${tool.name} is being made`} /></Card>
        : make.isError ? <Card><Refused error={make.error} tool={tool} all={all} onRetry={() => make.mutate(make.variables)} /></Card>
          : result && <Result {...props} {...result} busy={make.isPending} onAgain={() => make.mutate(result.form)} />}
    </>
  );
}
