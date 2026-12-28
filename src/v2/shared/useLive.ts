import { useMemo } from 'react';
import { useData } from '../data/api';
import { useUser } from '../data/session';
import { open } from '../frame/access';
import { liveNow, type Live } from './live';

/** Live classes of the school that run or are still to come. `watch`: asks again every minute. */
export function useLive(watch = false) {
  const user = useUser(), on = open({ feature: 'Edu OTT' }, user);
  const list = useData<Live[]>(`/api/${user.role}/streams`, { enabled: on, refetchInterval: watch && 60_000 });
  return { live: useMemo(() => liveNow(list.data ?? []), [list.data]), loading: on && list.isPending, failed: list.isError && !list.data, retry: () => void list.refetch() };
}
