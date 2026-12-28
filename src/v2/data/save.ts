import { useToast } from '@/hooks/use-toast';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { reload, useOnce, useSend } from './api';
import { trouble } from './trouble';

type Said = string | { title: string; description?: string; variant?: 'destructive' };
/** Send, say in a short message how it went, and only then go on. `said` can read the answer: the server may have done only a part. */
export function useSave<Body, T = unknown>(method: Parameters<typeof useSend>[0], path: string | ((body: Body) => string), refresh: string[]) {
  return useWork(useSend<Body, T>(method, path, refresh));
}
/** The same for work of several calls. What was done before a fault is loaded again too. */
export function useSteps<Body, T>(work: (body: Body) => Promise<T>, refresh: string[]) {
  const client = useQueryClient();
  return useWork(useMutation<T, Error, Body>({ mutationFn: useOnce(work), onSettled: () => reload(client, refresh) }));
}
function useWork<Body, T>(send: { isPending: boolean; mutateAsync: (body: Body) => Promise<T> }) {
  const { toast } = useToast();
  return {
    busy: send.isPending,
    // the promise, not the callbacks of `mutate`: those stay silent when the fresh list has already taken this part away
    run: (body: Body, said: Said | ((answer: T) => Said), then?: (answer: T) => void) => void send.mutateAsync(body).then((r) => { const words = typeof said === 'function' ? said(r) : said; toast(typeof words === 'string' ? { title: words } : words); then?.(r); }, (e: Error) => toast({ ...trouble(e), variant: 'destructive' })),
  };
}
