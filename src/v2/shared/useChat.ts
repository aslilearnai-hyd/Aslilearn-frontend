import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-config';
import { preparePhoto } from '@/lib/prepare-photo';
import { conversationPayload, readVidyaReply, type VidyaReply } from '@/lib/vidya-chat';
import { api, ApiError, useApi } from '../data/api';

export type Turn = { role: 'user' | 'assistant'; content: string; citations?: VidyaReply['citations']; actions?: VidyaReply['actions'] };
/** Where a talk is asked and kept. `turns` reads what the server kept. */
export type Talk = { ask: string; history: string; /** Photo questions are kept with the talk of students, wherever they are asked. */ photos: string; turns: (kept: Kept) => Turn[] };
type Kept = { messages?: Turn[]; items?: { prompt: string; responseText: string }[] };
const PHOTOS = '/api/vidya/mentor/history';
export const STUDENT_TALK: Talk = { ask: '/api/vidya/student/chat', history: PHOTOS, photos: PHOTOS, turns: (kept) => kept.messages ?? [] };
export const TEACHER_TALK: Talk = { ...STUDENT_TALK, ask: '/api/vidya/teacher/chat' };
/** The platform and school offices: Vidya answers from the live numbers. A question that got no answer is left out. */
export const OFFICE_TALK: Talk = { ask: '/api/vidya/control/query', history: '/api/vidya/control/history', photos: PHOTOS, turns: (kept) => (kept.items ?? []).filter((i) => i.prompt && i.responseText).flatMap((i) => [{ role: 'user', content: i.prompt }, { role: 'assistant', content: i.responseText }]) };

/** One talk with Vidya. The server keeps it; this shows it, sends the next question and lets the answer grow while it comes. */
export function useChat({ ask: address, history, photos, turns: read }: Talk) {
  const client = useQueryClient(), kept = useApi<Kept>(history, { staleTime: Infinity, gcTime: 0, refetchOnWindowFocus: false });
  const [added, setAdded] = useState<Turn[]>([]), [coming, setComing] = useState<string | null>(null), [error, setError] = useState<Error | null>(null), busy = useRef(false);
  const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const turns = [...(kept.data ? read(kept.data) : []), ...added];

  /** Shows the question at once. False: it did not work, and the question is not in the talk any more. */
  async function run(asked: string, work: () => Promise<VidyaReply>): Promise<boolean> {
    if (busy.current) return false;
    busy.current = true; setError(null); setComing(''); setAdded((a) => [...a, { role: 'user', content: asked }]);
    try {
      const reply = await work();
      if (!reply.message) throw new Error('No answer came back.');
      setAdded((a) => [...a, { role: 'assistant', content: reply.message!, citations: reply.citations, actions: reply.actions }]);
      return true;
    } catch (e) {
      setAdded((a) => a.slice(0, -1)); setError(e as Error);
      return false;
    } finally { busy.current = false; setComing(null); }
  }
  const ask = (message: string) => run(message, async () => {
    const res = await apiFetch(`${address}?stream=1`, { method: 'POST', body: JSON.stringify({ message, history: conversationPayload(turns) }) });
    if (!res.ok) { const data = await res.json().catch(() => null); throw new ApiError(data?.message ?? 'Vidya could not answer.', res.status, data?.code); }
    return readVidyaReply(res, (t) => { if (alive.current) setComing(t); });
  });
  const askPhoto = (file: File, words: string) => run(`Photo: ${words}`, async () => {
    const image = await preparePhoto(file).catch(() => { throw new ApiError('This picture could not be opened. Use a photo or a screenshot.', 415); });
    const { analysis, message } = await api<{ analysis?: string; message?: string }>('/api/ai-chat/analyze-image', { method: 'POST', body: { image, mimeType: 'image/jpeg', context: words, history: conversationPayload(turns) } });
    return { message: analysis || message };
  });
  const clear = async () => { for (const place of new Set([history, photos])) await api(place, { method: 'DELETE' }); setAdded([]); setError(null); client.setQueryData(['v2', history], {}); };
  return { turns, coming, error, ask, askPhoto, clear, loading: kept.isLoading, failed: kept.isError, retry: () => void kept.refetch() };
}
