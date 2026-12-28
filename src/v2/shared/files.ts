import { API_BASE_URL, getProtectedFileOpenUrl } from '@/lib/api-config';

/** The server stores its own files as "/uploads/…"; pictures from elsewhere have a whole address. */
export const fileUrl = (path = '') => (!path || /^(https?:|data:|blob:)/i.test(path) ? path : `${API_BASE_URL}/${path.replace(/^\/+/, '')}`);
/** A picture of a question. An own one is asked for directly: the server knows who is signed in. */
export const pictureUrl = (path: string) => (path.startsWith('/') ? fileUrl(path) : getProtectedFileOpenUrl(path, 'figure'));
