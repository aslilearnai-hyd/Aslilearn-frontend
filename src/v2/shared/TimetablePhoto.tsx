import { useEffect, useState, type ReactNode } from 'react';
import { format } from 'date-fns';
import { ArrowUpRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '@/lib/api-config';
import { ApiError } from '../data/api';
import { buttonClass, Card, Head } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import './week.css';

/** `classId`: the school keeps one picture for each class; the own picture of a teacher has none. */
export type Photo = { imageUrl: string; label: string; updatedAt: string; classId?: string } | null;
/** Only signed-in people may load the picture, so it comes as a file and not as a plain address. */
function usePicture(photo: Photo | undefined) {
  // the browser keeps an address for five minutes: a new picture needs a new one
  const path = `/api/timetable/photo/file?${new URLSearchParams({ at: photo?.updatedAt ?? '', ...(photo?.classId && { classId: photo.classId }) })}`, file = useQuery({
    queryKey: ['v2', path], enabled: Boolean(photo),
    queryFn: async () => { const res = await apiFetch(path); if (!res.ok) throw new ApiError('The picture did not load.', res.status); return res.blob(); },
  });
  const [src, setSrc] = useState('');
  useEffect(() => { if (!file.data) return; const url = URL.createObjectURL(file.data); setSrc(url); return () => URL.revokeObjectURL(url); }, [file.data]);
  return { src, gone: (file.error as ApiError | null)?.status === 404, failed: file.isError, retry: () => void file.refetch() };
}

/** The picture of a timetable. `title` and `lost`: in the words of the page. */
export function TimetablePhoto({ photo, title, note, lost, children }: { photo: NonNullable<Photo>; title: string; note: string; lost: string; children?: ReactNode }) {
  const { src, gone, failed, retry } = usePicture(photo);
  const [bad, setBad] = useState(''), broken = Boolean(src) && bad === src; // the next picture starts afresh
  return (
    <Card>
      <Head title={title} note={`${note}, ${format(new Date(photo.updatedAt), 'd MMMM yyyy')}`}>
        {children}
        {src && !broken && <a className={buttonClass('plain', true)} href={src} target="_blank" rel="noopener noreferrer">Full size<ArrowUpRight aria-hidden="true" /></a>}
      </Head>
      {gone || broken ? <Empty picture="cloud" title="The picture cannot be shown" text={lost} />
        : failed ? <Failed what="The picture" onRetry={retry} />
        : src ? <img className="timetable-photo" src={src} alt={title} onError={() => setBad(src)} /> : <Loading label="Loading the picture" />}
    </Card>
  );
}
