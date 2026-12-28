import { apiFetch } from '@/lib/api-config';
import { ApiError } from './api';

/** Saves a file that only signed-in people may load. */
export async function download(path: string, fileName: string) {
  const res = await apiFetch(path);
  if (!res.ok) throw new ApiError('The file could not be loaded. Try again.', res.status);
  save(await res.blob(), fileName);
}

export function save(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement('a'), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000); // Safari still reads it after the click
}
/** Saves text that was made here. The mark in front tells Excel that it is UTF-8. */
export const saveText = (text: string, name: string) => save(new Blob(['\uFEFF', text], { type: 'text/csv;charset=utf-8' }), name);
