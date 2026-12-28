import { ArrowUpRight } from 'lucide-react';
import { getProtectedFileOpenUrl } from '@/lib/api-config';
import { buttonClass, Chip, Row } from '../kit/basics';
import { Thing } from '../kit/Thing';

export const OpenFile = ({ url, title }: { url: string; title: string }) => {
  const href = getProtectedFileOpenUrl(url, title);
  return href ? (
    <a className={buttonClass('plain', true)} href={href} target="_blank" rel="noopener noreferrer" aria-label={`Open ${title}`}>Open<ArrowUpRight aria-hidden="true" /></a>
  ) : <Chip tone="warn">Not available</Chip>;
};
export const FileRow = ({ url, title, note }: { url: string; title: string; note?: string }) => (
  <Row lead={<Thing name="paper" />} title={title} note={note}><OpenFile url={url} title={title} /></Row>
);
