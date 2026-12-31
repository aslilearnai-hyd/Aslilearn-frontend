import { useRef } from 'react';
import { useMutation, useQuery, useQueryClient, type QueryClient, type UseQueryOptions } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-config';
import { keep, kept } from './kept';

export class ApiError extends Error {
  constructor(message: string, readonly status: number, /** What went wrong, as the server names it: 'PAYMENT_REQUIRED'. */ readonly code?: string) { super(message); }
}

/** One way to call the backend. Its own message is shown to the user when it sends one. */
export async function api<T>(path: string, init?: { method?: string; body?: unknown; signal?: AbortSignal; keepalive?: boolean }): Promise<T> {
  const { body, ...rest } = init ?? {};
  const res = await apiFetch(path, { ...rest, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.success === false) throw new ApiError(data?.message ?? `The server answered with an error (${res.status}).`, res.status, data?.code);
  return data as T;
}

type Options<T, R> = Omit<UseQueryOptions<T, Error, R>, 'queryKey' | 'queryFn'>;
export const useApi = <T, R = T>(path: string, options?: Options<T, R>) =>
  useQuery<T, Error, R>({
    queryKey: ['v2', path], queryFn: async ({ signal }) => { const data = await api<T>(path, { signal }); keep(path, data); return data; },
    initialData: () => kept<T>(path), initialDataUpdatedAt: 0, // shown at once after a reload; age 0 has the server asked behind it
    ...options });

/** Most answers are { success, data }. */
export const useData = <T>(path: string, options?: Options<{ data: T }, T>) =>
  useApi<{ data: T }, T>(path, { select: (r) => r.data, ...options });

/** Load again everything whose address starts with one of `refresh`. */
export const reload = (client: QueryClient, refresh: string[]) => client.invalidateQueries({ predicate: (q) => refresh.some((r) => String(q.queryKey[1] ?? '').startsWith(r)) });

/** The same thing asked again while it is under way is one piece of work: a button locks a moment late, so a double click comes through twice. */
export function useOnce<Body, T>(work: (body: Body) => Promise<T>, where: (body: Body) => string = () => '') {
  const going = useRef(new Map<string, Promise<T>>());
  return (body: Body) => {
    const same = `${where(body)} ${JSON.stringify(body)}`, open = going.current.get(same);
    if (open) return open;
    const fresh = work(body).finally(() => going.current.delete(same));
    going.current.set(same, fresh);
    return fresh;
  };
}

/** Send, then load again everything whose address starts with one of `refresh`. */
export function useSend<Body, T = unknown>(method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', path: string | ((body: Body) => string), refresh: string[] = []) {
  const client = useQueryClient();
  const where = (body: Body) => (typeof path === 'string' ? path : path(body));
  const once = useOnce((body: Body) => api<T>(where(body), { method, body: method === 'DELETE' ? undefined : body }), where);
  return useMutation<T, Error, Body>({
    mutationFn: once,
    onSuccess: () => reload(client, refresh),
  });
}
