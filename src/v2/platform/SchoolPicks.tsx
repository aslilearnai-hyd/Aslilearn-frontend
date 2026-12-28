import { useState } from 'react';
import { Button } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { SearchBox } from '../kit/Field';
import { isActive, nameOf, useSchools } from './data';

/** Which schools. Every school that is not switched off can be chosen. */
export function SchoolPicks({ value, error, onChange }: { value: string[]; error?: string; onChange: (ids: string[]) => void }) {
  const [typed, setTyped] = useState(''), all = (useSchools().data ?? []).filter(isActive), shown = all.filter((s) => nameOf(s).toLowerCase().includes(typed.trim().toLowerCase()));
  return (
    <div className="whole schools-pick">
      {all.length > 8 && <SearchBox label="Find a school" value={typed} onChange={setTyped} />}
      <Choices many short label="Schools" help={`${value.length} of ${all.length} chosen`} error={error} options={shown.map((s) => ({ value: s.id, title: nameOf(s) }))} value={value} onChange={onChange} />
      <div className="two"><Button look="plain" small onClick={() => onChange([...new Set([...value, ...shown.map((s) => s.id)])])}>Choose all</Button><Button look="quiet" small onClick={() => onChange([])}>Choose none</Button></div>
    </div>
  );
}
