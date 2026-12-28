import { useId, type ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { Tiles } from './basics';

export type Choice<T extends string> = { value: T; title: string; note?: ReactNode; end?: ReactNode };

/** A few choices as cards, all visible, with room for a word about each. Native radio buttons, or check boxes with `many`. `short`: only words, side by side. */
export function Choices<T extends string>({ label, help, error, options, value, onChange, many, short }: {
  label: string; help?: string; error?: string; options: Choice<T>[]; value: T[]; onChange: (value: T[]) => void; many?: boolean; short?: boolean;
}) {
  const name = useId(), under = error || help;
  const press = (v: T) => onChange(!many ? [v] : value.includes(v) ? value.filter((x) => x !== v) : [...value, v]);
  const cards = options.map((o) => (
    <label key={o.value} className="pick">
      <input type={many ? 'checkbox' : 'radio'} name={name} checked={value.includes(o.value)} onChange={() => press(o.value)} />
      <span><b>{o.title}</b>{o.note && <small>{o.note}</small>}</span>
      {o.end && <span className="pick-end">{o.end}</span>}
    </label>
  ));
  return (
    <fieldset className="picks-set" aria-describedby={under ? `${name}-under` : undefined}>
      <legend>{label}</legend>
      {under && <p id={`${name}-under`} className={error ? 'field-error' : 'soft field-help'}>{error && <CircleAlert aria-hidden="true" />}{under}</p>}
      {short ? <div className="picks-short">{cards}</div> : <Tiles className="picks">{cards}</Tiles>}
    </fieldset>
  );
}
