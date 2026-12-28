import { useMemo } from 'react';
import { Link } from 'wouter';
import { Sheet } from '../frame/Frame';
import { buttonClass, Card } from '../kit/basics';
import { SearchBox } from '../kit/Field';
import { Empty, Failed, Loading } from '../kit/States';
import { useEduOtt, useLibrary } from './data';
import { trackGroups } from '../shared/track';
import { useTyped } from '../shared/address';
import { LessonGroup } from './LessonRow';

/** Videos of the IIT tracks. When there are none, the server says why. */
export default function EduOtt() {
  const { contents, message, failed, retry } = useEduOtt();
  const [text, setText] = useTyped(), more = useLibrary().contents.some((c) => c.type === 'Video');
  const groups = useMemo(() => trackGroups(contents ?? [], text), [contents, text]);
  if (!contents) return <Sheet><Card>{failed ? <Failed what="The videos" onRetry={retry} /> : <Loading rows={6} label="Loading the videos" />}</Card></Sheet>;
  if (!contents.length) return <Sheet><Card><Empty picture="screen" title="No IIT videos for you yet" text={message ?? 'Your school has not added them.'}>{more && <Link href="/asli-prep-content?type=Video" className={buttonClass('plain')}>Videos of your subjects</Link>}</Empty></Card></Sheet>;
  return (
    <Sheet>
      <SearchBox label="Search a topic or video" value={text} onChange={setText} />
      {groups.length ? groups.map(([title, lessons]) => <LessonGroup key={title} title={title} lessons={lessons} />) : <Card><Empty picture="screen" title="Nothing found" text="Try a shorter word, or the name of the chapter." /></Card>}
    </Sheet>
  );
}
