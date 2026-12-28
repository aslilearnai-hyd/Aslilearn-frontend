import { forwardRef, useState, type ComponentPropsWithoutRef } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { IconButton } from './basics';
import { Field, type FieldText } from './Field';

/** A password that can be looked at, so nobody has to type it twice. */
export const PasswordField = forwardRef<HTMLInputElement, ComponentPropsWithoutRef<'input'> & FieldText>(function PasswordField({ label, help, error, hideLabel, ...rest }, ref) {
  const [shown, setShown] = useState(false);
  return (
    <Field {...{ label, help, error, hideLabel }}>{(ids) => (
      <div className="login-password">
        <input {...rest} {...ids} ref={ref} className="box" type={shown ? 'text' : 'password'} />
        <IconButton icon={shown ? EyeOff : Eye} label={shown ? 'Hide password' : 'Show password'} onClick={() => setShown(!shown)} />
      </div>
    )}</Field>
  );
});
