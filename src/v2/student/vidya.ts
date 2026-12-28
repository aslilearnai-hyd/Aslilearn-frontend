import { useUser } from '../data/session';
import { open } from '../frame/access';

export const useVidya = () => open({ feature: 'Vidya AI' }, useUser());
export const vidyaLink = (prompt: string) => `/ai-tutor?prompt=${encodeURIComponent(prompt)}`;
