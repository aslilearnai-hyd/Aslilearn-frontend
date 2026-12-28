import { forwardRef, useId, useRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';
import { CircleAlert, Search, X } from 'lucide-react';
import { useSlide } from './slide';

export type FieldText = { label: string; help?: string; error?: string; hideLabel?: boolean };

/** Label above, help or error below. `children` gets the ids that tie them together for screen readers. */
export function Field({ label, help, error, hideLabel, children }: FieldText & {
  children: (ids: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode;
}) {
  const id = useId();
  const under = error || help;
  return (
    <div className="field">
      <label id={`${id}-label`} htmlFor={id} className={hideLabel ? 'only-readers' : undefined}>{label}</label>
      {children({ id, 'aria-describedby': under ? `${id}-under` : undefined, 'aria-invalid': error ? true : undefined })}
      {under && (
        <p id={`${id}-under`} className={error ? 'field-error' : 'soft field-help'}>
          {error && <CircleAlert aria-hidden="true" />}{under}
        </p>
      )}
    </div>
  );
}

export const TextField = forwardRef<HTMLInputElement, ComponentPropsWithoutRef<'input'> & FieldText>(function TextField({ label, help, error, hideLabel, ...rest }, ref) {
  return <Field {...{ label, help, error, hideLabel }}>{(ids) => <input {...rest} {...ids} ref={ref} className="box" />}</Field>;
});

export const TextArea = forwardRef<HTMLTextAreaElement, ComponentPropsWithoutRef<'textarea'> & FieldText>(function TextArea({ label, help, error, hideLabel, ...rest }, ref) {
  return <Field {...{ label, help, error, hideLabel }}>{(ids) => <textarea rows={4} {...rest} {...ids} ref={ref} className="box" />}</Field>;
});

export function SearchBox({ value, onChange, label }: { value: string; onChange: (text: string) => void; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <div className="search">
      <Search aria-hidden="true" />
      <input ref={input} type="search" className="box" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label} />
      {value && <button type="button" aria-label="Clear search" onClick={() => { onChange(''); input.current?.focus(); }}><X aria-hidden="true" /></button>}
    </div>
  );
}

/** Two to five choices that are all visible at once. Native radio buttons, so arrow keys work. */
export function Segment<T extends string>({ label, showLabel, options, value, onChange }: {
  label: string; /** In a form it stands above, like the label of a field. */ showLabel?: boolean; options: { value: T; label: string }[]; value: T; onChange: (value: T) => void;
}) {
  const name = useId(), bar = useRef<HTMLFieldSetElement>(null);
  useSlide(bar, name, 'input:checked + span', value);
  const box = (
    <fieldset ref={bar} className="segment">
      <legend className="only-readers">{label}</legend>
      {options.map((o) => (
        <label key={o.value}>
          <input type="radio" name={name} checked={o.value === value} onChange={() => onChange(o.value)} />
          <span>{o.label}</span>
        </label>
      ))}
    </fieldset>
  );
  return showLabel ? <div className="field"><span className="field-name" aria-hidden="true">{label}</span>{box}</div> : box;
}
