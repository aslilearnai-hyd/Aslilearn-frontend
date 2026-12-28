import { useState } from 'react';
import { SCHOOL_PORTAL_MODULE_GROUPS, STUDENT_PORTAL_MODULE_GROUPS, TEACHER_PORTAL_MODULE_GROUPS, type RoleVidyaState } from '@/lib/school-role-access';
import { Choices } from '../kit/Choices';
import { Segment, TextField } from '../kit/Field';
import type { Access } from './data';

type Who = keyof Access;
const PARTS = { admin: SCHOOL_PORTAL_MODULE_GROUPS, teacher: TEACHER_PORTAL_MODULE_GROUPS, student: STUDENT_PORTAL_MODULE_GROUPS };
export const ROLES: { value: Who; label: string }[] = [{ value: 'admin', label: 'School office' }, { value: 'teacher', label: 'Teachers' }, { value: 'student', label: 'Students' }];
const partsOf = (who: Who) => PARTS[who].flatMap((g) => g.modules);

const Limit = ({ label, on, value, onSwitch, onValue }: { label: string; on: boolean; value: number; onSwitch: (on: boolean) => void; onValue: (n: number) => void }) => (
  <div className="limit">
    <label className="check"><input type="checkbox" checked={on} onChange={(e) => onSwitch(e.target.checked)} />{label}</label>
    {on && <TextField label="How many a day" type="number" min={1} max={10000} value={value} onChange={(e) => onValue(Math.min(10000, Math.max(1, Math.floor(+e.target.value) || 1)))} />}
  </div>
);

/** What each role of a school may open, and how much of Vidya. */
export function RoleAccess({ value, onChange }: { value: Access; onChange: (next: Access) => void }) {
  const [who, setWho] = useState<Who>('admin'), block = value[who], parts = partsOf(who), all = parts.map((p) => p.id), { vidya } = block;
  const set = (change: Partial<typeof block>) => onChange({ ...value, [who]: { ...block, ...change } });
  const limit = (change: Partial<RoleVidyaState>) => { const next = { ...vidya, ...change }; set({ vidya: { ...next, vidyaUsageMode: next.vidyaLimitChatbot || next.vidyaLimitTools ? 'limited' : 'unlimited' } }); };
  return (
    <div className="access">
      <Segment label="Role" options={ROLES} value={who} onChange={setWho} />
      <Segment label="What they can open" showLabel options={[{ value: 'unlimited', label: 'Everything' }, { value: 'limited', label: 'Only some parts' }]} value={block.accessMode} onChange={(accessMode) => set({ accessMode, features: accessMode === 'unlimited' ? all : block.features })} />
      {block.accessMode === 'limited' && <Choices many label="Parts" options={parts.map((p) => ({ value: p.id, title: p.title, note: p.description }))} value={block.features} onChange={(features) => set({ features })} />}
      <fieldset className="limits">
        <legend>Vidya AI</legend>
        <label className="check"><input type="checkbox" checked={vidya.enabled} onChange={(e) => set({ vidya: { ...vidya, enabled: e.target.checked } })} />Chat with Vidya is on</label>
        <Limit label="Limit the questions to Vidya" on={vidya.vidyaLimitChatbot} value={vidya.vidyaChatPerDay} onSwitch={(on) => limit({ vidyaLimitChatbot: on })} onValue={(n) => limit({ vidyaChatPerDay: n })} />
        <Limit label="Limit the new answers of the AI tools" on={vidya.vidyaLimitTools} value={vidya.vidyaGenerationsPerDay} onSwitch={(on) => limit({ vidyaLimitTools: on })} onValue={(n) => limit({ vidyaGenerationsPerDay: n })} />
      </fieldset>
    </div>
  );
}

/** The same in words, for the page of a school. */
export const accessWords = (a: Access): [string, string][] => ROLES.map(({ value, label }) => {
  const { accessMode, features, vidya } = a[value], limits = [vidya.vidyaLimitChatbot && `${vidya.vidyaChatPerDay} questions a day`, vidya.vidyaLimitTools && `${vidya.vidyaGenerationsPerDay} new answers a day`].filter(Boolean).join(', ');
  return [label, `${accessMode === 'unlimited' ? 'Everything' : partsOf(value).filter((p) => features.includes(p.id)).map((p) => p.title).join(', ')}. Vidya ${vidya.enabled ? 'on' : 'off'}${limits && `, ${limits}`}.`];
});
