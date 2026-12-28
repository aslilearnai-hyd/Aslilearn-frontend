import { useState } from 'react';
import { Command } from 'cmdk';
import { Check, ChevronDown, Search } from 'lucide-react';
import { Field, type FieldText } from './Field';
import { Pop } from './Overlay';

export type Option = { value: string; label: string; note?: string; group?: string };

/** The search line shows only when the list is long enough to need it. */
const LONG_LIST = 8;
/** cmdk reads an empty value as "no value", but "All classes" has the value ''. */
const key = (value: string) => `=${value}`;

/** The search list itself. Also used inside other pop-ups. */
export function OptionList({ label, options, value, onPick, search }: {
  label: string; options: Option[]; value: string; onPick: (value: string) => void; search?: boolean;
}) {
  const groups = [...new Set(options.map((o) => o.group ?? ''))];
  const long = search || options.length >= LONG_LIST;
  /** With a mouse you can type at once. On touch the list gets the focus, so the screen keyboard stays down, except when typing is what you came for. */
  const type = search || matchMedia('(pointer: fine)').matches;
  return (
    <Command
      className="options" label={label} loop data-first={type ? undefined : ''} defaultValue={key(value)}
      filter={(_, typed, words) => ((words ?? []).join(' ').toLowerCase().includes(typed.trim().toLowerCase()) ? 1 : 0)}
    >
      {/* always there: a screen reader follows the arrow keys through it */}
      <div className={long ? 'options-search' : 'only-readers'}><Search aria-hidden="true" /><Command.Input placeholder="Type to search" aria-label={label} data-first={type ? '' : undefined} /></div>
      <Command.List>
        <Command.Empty>{options.length ? 'Nothing found. Try a shorter word.' : 'Nothing to choose from yet.'}</Command.Empty>
        {groups.map((g) => (
          <Command.Group key={g} heading={g || undefined}>
            {options.filter((o) => (o.group ?? '') === g).map((o) => (
              <Command.Item key={o.value} value={key(o.value)} keywords={[o.label, o.note ?? '', g]} onSelect={() => onPick(o.value)} data-chosen={o.value === value}>
                <span>{o.label}{o.note && <small>{o.note}</small>}</span>
                {o.value === value && <><Check aria-hidden="true" /><span className="only-readers">chosen</span></>}
              </Command.Item>
            ))}
          </Command.Group>
        ))}
      </Command.List>
    </Command>
  );
}

export function Select({ label, help, error, hideLabel, options, value, onChange, placeholder = 'Choose', disabled }: FieldText & {
  options: Option[]; value: string; onChange: (value: string) => void; placeholder?: string; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const chosen = options.find((o) => o.value === value);
  return (
    <Field {...{ label, help, error, hideLabel }}>{(ids) => (
      <Pop
        open={open} onOpenChange={setOpen} title={label}
        trigger={
          <button type="button" className="box select-box" disabled={disabled} {...ids} aria-labelledby={`${ids.id}-label ${ids.id}-value`}>
            <span id={`${ids.id}-value`} className={chosen ? '' : 'soft'}>{chosen?.label ?? (value ? 'Not in the list any more' : placeholder)}</span>
            <ChevronDown aria-hidden="true" />
          </button>
        }
      >
        <OptionList label={label} options={options} value={value} onPick={(v) => { onChange(v); setOpen(false); }} />
      </Pop>
    )}</Field>
  );
}
