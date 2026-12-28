import { useState, type ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { TrackedVideo, TrackedYouTubeIframe } from '@/components/tracked-video';
import { getProtectedFileOpenUrl } from '@/lib/api-config';
import { extractYouTubeId } from '@/lib/eduott-video-utils';
import { useUser } from '../data/session';
import { buttonClass } from '../kit/basics';
import { Empty } from '../kit/States';
import type { ThingName } from '../kit/Thing';
import { drivePreview, kindOf, lessonTitle, typeLook, type Content } from './lesson';
import './learn.css';

const Instead = ({ href, title, text, picture = 'cloud' }: { href?: string; title: string; text: string; picture?: ThingName }) => (
  <Empty picture={picture} title={title} text={text}>{href && <a className={buttonClass('plain')} href={href} target="_blank" rel="noopener noreferrer">{picture === 'cloud' ? 'Open in a new tab' : 'Open the file'}<ArrowUpRight aria-hidden="true" /></a>}</Empty>
);

/** Shows or plays one lesson. */
export function Player({ lesson }: { lesson: Content }) {
  const [broken, setBroken] = useState(false);
  const title = lessonTitle(lesson), raw = lesson.fileUrl ?? '', kind = kindOf(lesson), href = getProtectedFileOpenUrl(raw, title);
  const watch = { watchVideoId: lesson._id, watchSubjectId: lesson.subject?._id }, allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  const tell = useUser().role === 'student' ? 'your teacher' : 'AsliLearn';
  if (kind === 'none' || !href) return <Instead title="The file is missing" text={`Tell ${tell}, so it can be added again.`} />;
  if (broken) return <Instead href={href} title="This cannot be played here" text={`Try it in a new tab. If it does not open there, tell ${tell}.`} />;
  const shown: Partial<Record<typeof kind, () => ReactNode>> = {
    youtube: () => { const id = extractYouTubeId(raw); return id && <TrackedYouTubeIframe {...watch} className="player" title={title} src={`https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`} allow={allow} allowFullScreen />; },
    drive: () => <iframe className="player" title={title} src={drivePreview(raw)} allow={allow} allowFullScreen />,
    video: () => <TrackedVideo {...watch} className="player" src={href} controls playsInline preload="metadata" onError={() => setBroken(true)} />,
    audio: () => <audio className="player-sound" src={href} controls preload="metadata" onError={() => setBroken(true)} />,
    image: () => <img className="player-picture" src={href} alt={title} onError={() => setBroken(true)} />,
  };
  return shown[kind]?.() || <Instead href={href} picture={typeLook(lesson.type).picture} title={title} text="This file opens in its own program." />;
}
