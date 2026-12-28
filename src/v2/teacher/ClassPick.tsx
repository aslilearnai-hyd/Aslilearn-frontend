import { useAddress } from '../shared/address';
import { Select } from '../kit/Select';
import { longName, type ClassRow } from './rules';

/** The filters in the address. `cls`: the chosen class; one that is gone counts as all classes. */
export function useFilters(classes?: ClassRow[]) {
  const { q, set } = useAddress();
  return { q, set, cls: classes?.find((c) => c._id === q.get('class')) };
}

/** With one class there is nothing to choose. */
export const ClassPick = ({ classes, value, onChange, hideLabel }: {
  classes: ClassRow[]; value?: ClassRow; onChange: (id: string) => void; hideLabel?: boolean;
}) => classes.length > 1 && (
  <Select
    label="Class" hideLabel={hideLabel} value={value?._id ?? ''} onChange={onChange}
    options={[{ value: '', label: 'All classes' }, ...classes.map((c) => ({ value: c._id, label: longName(c) }))]}
  />
);
