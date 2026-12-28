import { Link } from 'wouter';
import { Sheet } from '../../frame/Frame';
import { useReach } from '../../frame/reach';
import { buttonClass, Card } from '../../kit/basics';
import { Empty, Failed, Loading } from '../../kit/States';
import { trackGroups } from '../track';
import { useTyped } from '../address';
import { LessonGroup } from './LessonRow';
import { useEduOtt, usePortal } from './library';
import { LibraryPick, useLibraryPick } from './LibraryPick';

/** Videos of the IIT tracks. When there are none, the server says why. */
export default function EduOtt() {
  const { contents, message, preview, failed, retry } = useEduOtt(), [text, setText] = useTyped(), pick = useLibraryPick(contents ?? []), reach = useReach(), { giver } = usePortal();
  if (!contents?.length) {
    return (
      <Sheet><Card>{contents ? (
        <Empty picture="screen" title="No IIT videos yet" text={message ?? `${giver} has not added them.`}>
          {reach('/learning-paths') && <Link href="/learning-paths?type=Video" className={buttonClass('plain')}>Videos of your subjects</Link>}</Empty>
      ) : failed ? <Failed what="The videos" onRetry={retry} /> : <Loading rows={6} label="Loading the videos" />}</Card></Sheet>
    );
  }
  const groups = trackGroups(pick.list, text);
  return (
    <Sheet note="Videos for IIT classes.">
      {preview && <Card><p className="heed">Your school has no IIT track yet. Students see these videos only when AsliLearn has given it one.</p></Card>}
      <LibraryPick pick={pick} text={text} onText={setText} />
      {groups.map(([title, lessons]) => <LessonGroup key={title} title={title} lessons={lessons} />)}
      {!groups.length && <Card><Empty picture="screen" title="Nothing found" text="Try a shorter word, or the name of the chapter." /></Card>}
    </Sheet>
  );
}
