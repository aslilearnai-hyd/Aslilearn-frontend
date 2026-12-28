import { isV2SixSectionStructured, mapV2StructuredToLegacy } from '../../lib/v2-structured-to-legacy.ts';

type Dict = Record<string, unknown>;
export type StoredText = {
  _id: string; toolName: string; toolDisplayName?: string; sourceType?: string; board?: string; productCategory?: string; classLabel: string; subject: string; topic?: string; subtopic?: string; createdAt?: string; content?: string; status?: string; reviewStatus?: string;
  metadata?: { structuredContent?: unknown; legacyStructuredContent?: unknown; bookTitle?: string; bookGenerator?: boolean; mergedInto?: string } & Dict; sectionGap?: { complete: boolean; missingSections?: string[]; optionalMissingSections?: string[] };
};
const isDict = (v: unknown): v is Dict => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
/** The copy that students and teachers get. The server prefers the second one, which it writes beside every new text. */
export function deliveredOf(t: Pick<StoredText, 'toolName' | 'metadata'>): unknown {
  const { legacyStructuredContent: second, structuredContent: first } = t.metadata ?? {};
  if (isDict(second)) return second;
  return isV2SixSectionStructured(first) ? mapV2StructuredToLegacy(t.toolName, first) ?? first : first ?? null;
}
/** The server changes only the first copy. With a second one a change would never reach a student. */
export const canChange = (t: Pick<StoredText, 'metadata' | 'sourceType'>) => !isDict(t.metadata?.legacyStructuredContent);

/** The steps from a tool down to its texts, with the names the server uses. */
export const STEPS = ['toolName', 'classLabel', 'subject', 'topic', 'subtopic'] as const;
export type StepKey = (typeof STEPS)[number];
/** The first step without a choice. An empty text is a choice: texts without a chapter. */
export const nextStep = (q: URLSearchParams) => STEPS.find((s) => !q.has(s));
/** Goes back to a step: it and everything below it is open again. */
export function upTo(q: URLSearchParams, step: StepKey) { const out = new URLSearchParams(q); STEPS.slice(STEPS.indexOf(step)).forEach((s) => out.delete(s)); return out; }

/** `at`: all places of the same sentence. The server keeps some of them two or three times. */
export type Leaf = { at: string[]; label: string; text: string };
export type LeafGroup = { key: string; title: string; leaves: Leaf[]; /** An entry of a list, like one question, with all its copies: it can be taken out. */ entry?: string[] };
const words = (key: string) => { const t = key.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').trim().toLowerCase(); return t.charAt(0).toUpperCase() + t.slice(1); };
const HIDDEN = /^(schema|tool|type|id|_id|slug|section|image|imageUrl|url|.*fingerprint|.*Ids?)$/i;
/** Every sentence of a stored text with its place, so each one can be changed where it stands. */
export function groupsOf(root: unknown): LeafGroup[] {
  const groups: LeafGroup[] = [];
  const walk = (v: unknown, path: (string | number)[], label: string, into: Leaf[]) => {
    if (typeof v === 'string') { if (v.trim()) into.push({ at: [path.join('.')], label, text: v }); }
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, [...path, i], `${label} ${i + 1}`.trim(), into));
    else if (isDict(v)) for (const [k, x] of Object.entries(v)) if (!HIDDEN.test(k)) walk(x, [...path, k], label ? `${label}: ${words(k).toLowerCase()}` : words(k), into);
  };
  const open = (v: unknown, path: (string | number)[], title: string) => {
    if (Array.isArray(v) && v.some(isDict)) { v.forEach((x, i) => { const inner = isDict(x) && Object.values(x).some((y) => Array.isArray(y) && y.some(isDict)), name = isDict(x) ? String(x.sectionName ?? x.title ?? '').slice(0, 80) : ''; if (inner) open(x, [...path, i], name || `${title} ${i + 1}`); else { const leaves: Leaf[] = []; walk(x, [...path, i], '', leaves); if (leaves.length) groups.push({ key: [...path, i].join('.'), title: `${title} ${i + 1}`, leaves, entry: [[...path, i].join('.')] }); } }); return; }
    if (isDict(v)) { const own: Leaf[] = []; const later: [string, unknown][] = []; for (const [k, x] of Object.entries(v)) { if (HIDDEN.test(k)) continue; if (isDict(x) || (Array.isArray(x) && x.some(isDict))) later.push([k, x]); else walk(x, [...path, k], words(k), own); } if (own.length) groups.push({ key: path.join('.') || 'top', title, leaves: own }); later.forEach(([k, x]) => open(x, [...path, k], k === 'questions' && title ? `${title}, question` : words(k))); }
  };
  open(root, [], '');
  const said = (g: LeafGroup) => JSON.stringify(g.leaves.map((l) => [l.label, l.text])), seen = new Map<string, LeafGroup>(), once = new Map<string, Leaf>();
  // the same question in another list. Not sentence by sentence, for an answer may read like an option and still be wrong
  const entries = groups.filter((g) => { if (!g.entry) return false; const first = seen.get(said(g)); if (!first) { seen.set(said(g), g); return true; } first.entry!.push(...g.entry); first.leaves.forEach((l, i) => l.at.push(...g.leaves[i].at)); return false; }), byText = new Map(entries.map((g) => [g.leaves[0].text, g]));
  return groups.flatMap((g) => {
    if (g.entry) return entries.includes(g) ? [g] : [];
    const leaves = g.leaves.filter((l) => {
      const entry = /\.\d+$/.test(l.at[0]) && byText.get(l.text); if (entry) { entry.entry!.push(...l.at); entry.leaves[0].at.push(...l.at); return false; } // a bare list of the questions
      const first = once.get(l.text); if (first) first.at.push(...l.at); else once.set(l.text, l); return !first;
    });
    return leaves.length ? [{ ...g, leaves }] : [];
  });
}
/** A copy with new words at some places and some entries taken out. */
export function withChanges(root: unknown, texts: Record<string, string>, out: string[]): unknown {
  const go = (v: unknown, at: string): unknown => {
    if (typeof v === 'string') return texts[at] ?? v;
    if (Array.isArray(v)) return v.flatMap((x, i) => { const key = at ? `${at}.${i}` : String(i); return out.includes(key) ? [] : [go(x, key)]; });
    if (isDict(v)) { const made = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, go(x, at ? `${at}.${k}` : k)])); if (Array.isArray(v.questions) && typeof v.count === 'number') made.count = (made.questions as unknown[]).length; return made; }
    return v;
  };
  return go(root, '');
}
