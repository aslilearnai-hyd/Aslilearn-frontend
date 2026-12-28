import { useId, useRef } from 'react';
import { flushSync } from 'react-dom';
import { CircleAlert, Plus, X } from 'lucide-react';
import { Button, IconButton } from '../kit/basics';
import { TextField } from '../kit/Field';
import { LETTERS } from './question';
import './office.css';

export type OptionText = { text: string; right: boolean };

/** The answers to choose from, two to six, and which of them is right. */
export function OptionsEdit({ options, many, error, onChange }: { options: OptionText[]; many?: boolean; error?: string; onChange: (options: OptionText[]) => void }) {
  const box = useRef<HTMLFieldSetElement>(null), words = useId(), name = useId(), mark = (i: number) => onChange(options.map((o, n) => (many ? (n === i ? { ...o, right: !o.right } : o) : { ...o, right: n === i })));
  const remove = (i: number) => { // the pressed button goes with it: the answer that stands there now takes the focus
    flushSync(() => onChange(options.filter((_, n) => n !== i)));
    box.current?.querySelectorAll<HTMLElement>('.option-line input:not([name])')[Math.min(i, options.length - 2)]?.focus();
  };
  return (
    <fieldset ref={box} className="options-edit whole" aria-describedby={words}>
      <legend>Answers</legend>
      <p id={words} className={error ? 'field-error' : 'soft'} role={error ? 'alert' : undefined}>
        {error ? <><CircleAlert aria-hidden="true" />{error}</> : many ? 'Tick every right one.' : 'Mark the right one.'}
      </p>
      {options.map((o, i) => (
        <div key={i} className="option-line">
          <input type={many ? 'checkbox' : 'radio'} name={name} checked={o.right} aria-label={`${LETTERS[i]} is right`} onChange={() => mark(i)} />
          <TextField hideLabel label={`Answer ${LETTERS[i]}`} placeholder={`Answer ${LETTERS[i]}`} value={o.text}
            onChange={(e) => onChange(options.map((x, n) => (n === i ? { ...x, text: e.target.value } : x)))} />
          {options.length > 2 && <IconButton icon={X} label={`Remove answer ${LETTERS[i]}`} onClick={() => remove(i)} />}
        </div>
      ))}
      {options.length < 6 && <div><Button look="quiet" small icon={Plus} onClick={() => onChange([...options, { text: '', right: false }])}>One more answer</Button></div>}
    </fieldset>
  );
}
