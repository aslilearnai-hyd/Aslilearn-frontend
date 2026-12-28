import { useEffect, useRef, useState } from 'react';
import { format, isToday } from 'date-fns';
import { Play, X } from 'lucide-react';
import { useSearch } from 'wouter';
import { ensureYoutubeEmbedFullscreen } from '@/lib/eduott-video-utils';
import { useToast } from '@/hooks/use-toast';
import { useSend } from '../data/api';
import { Sheet } from '../frame/Frame';
import { Button, Boxes, Card, Chip, Head, Row } from '../kit/basics';
import { Empty, Failed, Loading } from '../kit/States';
import { Thing } from '../kit/Thing';
import { useUser } from '../data/session';
import { classWords } from '../lib/text';
import { kindOf } from './lesson';
import type { Live as LiveClass } from './live';
import { useLive } from './useLive';
import './learn.css';

const when = (l: LiveClass) => { if (!l.scheduledStartTime) return ''; const at = new Date(l.scheduledStartTime); return `${isToday(at) ? 'Today' : format(at, 'EEE, d MMM')}, ${format(at, 'h:mm aaa')}`; };
/** A coming class opens a little before its time. Joining earlier would only write down that somebody was there. */
const EARLY = 30 * 60_000;
const canJoin = (l: LiveClass) => l.status === 'live' || (Boolean(l.scheduledStartTime) && new Date(l.scheduledStartTime!).getTime() - Date.now() < EARLY);
/** Who looks after more classes than one also reads for which one it is. */
const about = (l: LiveClass, cls: boolean) => [cls && /^\d+$/.test(l.classNumber ?? '') && classWords(l.classNumber!), l.streamerTeacher?.fullName ?? l.streamer?.fullName, l.subject?.name, when(l)].filter(Boolean).join(', ');

/** Live classes of the school: what runs and what comes. */
export default function LiveClasses() {
  const { role } = useUser(), student = role === 'student', planner = role === 'admin' ? 'AsliLearn' : 'your school';
  const wanted = new URLSearchParams(useSearch()).get('id');
  const { live, loading, failed, retry } = useLive(true), { toast } = useToast();
  const [watching, setWatching] = useState<{ live: LiveClass; url: string }>(), [broken, setBroken] = useState(false);
  // The server writes down who joined, and gives the address of the picture
  const join = useSend<{ id: string }, { data: { embedUrl: string } }>('POST', ({ id }) => `/api/streams/${id}/join`);
  const watch = (l: LiveClass) => join.mutate({ id: l._id }, { onSuccess: ({ data }) => { setBroken(false); setWatching({ live: l, url: data.embedUrl }); }, onError: (e) => toast({ variant: 'destructive', title: 'The class did not open', description: e.message }) });
  const player = useRef<HTMLDivElement>(null), on = watching?.live._id;
  useEffect(() => { if (!on) return; player.current?.querySelector('h2')?.focus({ preventScroll: true }); player.current?.scrollIntoView({ block: 'start' }); }, [on]); // it opens above the list
  const list = [...live].sort((a, b) => Number(b._id === wanted) - Number(a._id === wanted));
  return (
    <Sheet>
      {watching && (
        <div ref={player} className="live-player"><Card>
          <Head title={watching.live.title} note={about(watching.live, !student)}><Button look="plain" icon={X} onClick={() => setWatching(undefined)}>Leave class</Button></Head>
          {broken ? <Empty picture="cloud" title="This class cannot be shown here" text={`Ask ${student ? 'your teacher' : planner} for the link.`} />
            : kindOf({ fileUrl: watching.url, type: 'Live' }) === 'video' ? <video className="player" src={watching.url} controls autoPlay playsInline onError={() => setBroken(true)} />
            : <iframe className="player" title={watching.live.title} src={ensureYoutubeEmbedFullscreen(watching.url)} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />}
        </Card></div>
      )}
      <Card>
        {loading ? <Loading label="Loading live classes" /> : failed && !live.length ? <Failed what="Live classes" onRetry={retry} />
          : !list.length ? <Empty picture="screen" title="No live class planned" text={student ? 'When a teacher plans one, you see the day and time here and in your calendar.' : `When ${planner} plans one, you see the day and time here.`} />
          : <><Head swap={on ? 'watching' : ''} title={list.some((l) => l.status === 'live') ? 'On now and coming up' : 'Coming up'} /><Boxes>{list.map((l) => (
              <Row key={l._id} lead={<Thing name="screen" tone={l.status === 'live' ? 'warn' : 'info'} />} title={l.title} note={[about(l, !student), l.description?.trim()].filter(Boolean).join('. ')}>
                {l.status === 'live' && <Chip tone="warn">On now</Chip>}
                {canJoin(l) && l._id !== watching?.live._id && <Button small look={l.status === 'live' ? 'main' : 'plain'} icon={Play} busy={join.isPending && join.variables.id === l._id} onClick={() => watch(l)} aria-label={`Join ${l.title}`}>Join</Button>}
              </Row>
            ))}</Boxes></>}
      </Card>
    </Sheet>
  );
}
