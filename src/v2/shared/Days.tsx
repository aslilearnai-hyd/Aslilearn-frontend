import { useLocation, useSearch } from 'wouter';
import { Segment } from '../kit/Field';

/** How far to look back. It stands in the address, so a link shows the same. */
export function useDays(choices = [7, 30, 90]): [number, JSX.Element, string] {
  const q = new URLSearchParams(useSearch()), [here, go] = useLocation(), asked = Number(q.get('days')), days = choices.includes(asked) ? asked : 30;
  return [days, <Segment key="days" label="How far back" options={choices.map((d) => ({ value: `${d}`, label: d === 365 ? '1 year' : `${d} days` }))} value={`${days}`} onChange={(d) => { q.set('days', d); go(`${here}?${q}`, { replace: true }); }} />, `days=${days}`];
}
