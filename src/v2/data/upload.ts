import { API_BASE_URL, UPLOAD_BASE_URL } from '@/lib/api-config';
import { keyForDirectUpload, tryRefreshOnce } from '@/lib/auth-fetch-interceptor';
import { getAuthToken } from '@/lib/auth-utils';
import { ApiError } from './api';
import { leave } from './session';

/** The server takes these, up to 25 MB. */
export const FILE_KINDS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.jpg', '.jpeg', '.png', '.webp'];
export const FILE_WORDS = 'photo, PDF, Word, PowerPoint, Excel or text';
export const FILE_MB = 25;

type Answer = { status: number; data: ({ success?: boolean; url?: string; logoUrl?: string; fileUrl?: string; thumbnailUrl?: string; imageUrl?: string; data?: { url?: string; imageUrl?: string }; message?: string }) | null };
/** Where it goes and under which name, and what else goes with it. The common place takes any kind of file. */
export type Place = { path: string; field: string; more?: Record<string, string> };
const COMMON: Place = { path: '/api/upload', field: 'file' };
/** fetch cannot tell how much is sent, so this one request goes the older way. */
const send = async (file: File, onPercent: (percent: number) => void, stop: AbortSignal, to: Place) => { const direct = await keyForDirectUpload(); return new Promise<Answer>((done, fail) => {
  if (stop.aborted) return fail(new ApiError('Stopped.', 0));
  const x = new XMLHttpRequest();
  x.open('POST', `${direct ? UPLOAD_BASE_URL : API_BASE_URL}${to.path}`);
  x.withCredentials = !direct;
  x.responseType = 'json';
  const key = direct ?? getAuthToken();
  if (key) x.setRequestHeader('Authorization', `Bearer ${key}`);
  x.upload.onprogress = (e) => { if (e.lengthComputable) onPercent((e.loaded / e.total) * 100); };
  x.onload = () => done({ status: x.status, data: x.response });
  x.onerror = () => fail(new ApiError('The file was not sent. Check your internet connection, then try again.', 0));
  stop.addEventListener('abort', () => { x.abort(); fail(new ApiError('Stopped.', 0)); });
  const body = new FormData();
  for (const [name, value] of Object.entries(to.more ?? {})) body.append(name, value);
  body.append(to.field, file);
  x.send(body);
}); };

/** Sends one file and gives back what the server says. `stop` breaks it off; it then fails, and nothing may be saved. */
export async function sendFile<T>(file: File, onPercent: (percent: number) => void, stop: AbortSignal, to: Place): Promise<T> {
  let answer = await send(file, onPercent, stop, to);
  if (answer.status === 401) { // the shared fetch renews the key or signs out by itself, this request does not pass there
    if (!await tryRefreshOnce()) leave();
    else if (!stop.aborted) answer = await send(file, onPercent, stop, to);
  }
  if (answer.status < 200 || answer.status > 299 || !answer.data || answer.data.success === false) throw new ApiError(answer.data?.message ?? 'The file was not saved. Try again.', answer.status);
  return answer.data as T;
}

/** Sends one file and gives back its address on the server. */
export async function uploadFile(file: File, onPercent: (percent: number) => void, stop: AbortSignal, to = COMMON): Promise<string> {
  const d = await sendFile<NonNullable<Answer['data']>>(file, onPercent, stop, to), url = d.url ?? d.logoUrl ?? d.fileUrl ?? d.thumbnailUrl ?? d.imageUrl ?? d.data?.url ?? d.data?.imageUrl; // every place of the server names it in its own way
  if (!url) throw new ApiError(d.message ?? 'The file was not saved. Try again.', 200);
  return url;
}
