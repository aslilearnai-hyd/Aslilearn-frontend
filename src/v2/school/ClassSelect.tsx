import { Select } from '../kit/Select';
import { longName } from '../shared/people';
import type { ClassRow } from './rules';

/** One of the classes. `first`: what stands before them, such as all classes. */
export const ClassSelect = ({ classes, first = [], ...rest }: {
  classes: ClassRow[]; first?: { value: string; label: string }[]; label?: string; hideLabel?: boolean; error?: string; value: string;
    onChange: (id: string) => void;
}) => <Select label="Class" {...rest} options={[...first, ...classes.map((c) => ({ value: c.id, label: longName(c) }))]} />;
