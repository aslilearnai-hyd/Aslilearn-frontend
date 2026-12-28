import { formatIitCategoryLabel } from '@/lib/products';
import { getLibraryContentProductCategory, isIitTrackContent } from '@/lib/library-content-labels';
import { findLessons, inOrder, type Content } from './lesson';

/** 'IIT Alpha' for a lesson of that track, '' for a lesson of the board. */
export const track = (c: Content) => { const code = getLibraryContentProductCategory(c); return code ? `IIT ${formatIitCategoryLabel(code)}` : isIitTrackContent(c) ? 'IIT' : ''; };

/** Subject and track; 'Physics IIT Alpha' names its track already. */
export const subjectAndTrack = (c: Content) => { const subject = c.subject?.name ?? '', own = track(c); return [subject, !subject.includes(own) && own].filter(Boolean).join(', '); };

/** Videos of the IIT tracks that fit the words, one group for each subject and track. */
export function trackGroups(contents: Content[], text: string): [string, Content[]][] {
  const map = new Map<string, Content[]>();
  for (const c of inOrder(findLessons(contents, { text }))) { const name = subjectAndTrack(c) || 'Other videos'; map.set(name, [...(map.get(name) ?? []), c]); }
  return [...map];
}
