import { formatDistanceToNowStrict } from 'date-fns';
import { Chip } from '../kit/basics';
import { isActive, isQuiet } from './people';

/** When somebody last signed in. A week without a sign-in stands out. */
export function LastSeen({ of }: { of: { isActive?: boolean; lastLogin?: string | null } }) {
  const words = of.lastLogin ? formatDistanceToNowStrict(new Date(of.lastLogin), { addSuffix: true, roundingMethod: 'floor' }) : 'Never';
  return !isActive(of) ? <Chip tone="info">Switched off</Chip> : isQuiet(of) ? <Chip tone="warn">{words}</Chip> : <>{words}</>;
}
