import { Trash2 } from 'lucide-react';
import { useSave } from '../data/save';
import type { Place } from '../data/upload';
import { Button, Card, Head } from '../kit/basics';
import { Sure } from '../kit/Sure';
import { SendPicture } from './SendPicture';
import { TimetablePhoto, type Photo } from './TimetablePhoto';

/** One picture of a timetable, to put up, change and delete. `to`: where it goes; `gone`: where it is deleted; `refresh`: what shows it. */
export function TimetableKeep({ photo, to, gone, refresh, title, note, first, why }: {
  photo: Photo; to: Place; gone: string; refresh: string; title: string; note: string; /** The head and its line while there is no picture. */ first: string; why: string;
}) {
  const away = useSave<void>('DELETE', gone, [refresh]);
  return <>
    {photo && (
      <TimetablePhoto photo={photo} title={title} note={note} lost="Put it up again below.">
        <Sure trigger={<Button look="quiet" small icon={Trash2}>Delete</Button>} title="Delete this picture?" note="Only the picture goes. You can put up another one."
          yes="Delete" busy={away.busy} run={(done) => away.run(undefined, 'The picture is deleted', done)} />
      </TimetablePhoto>
    )}
    <Card>
      <Head swap={photo ? 'other' : 'first'} title={photo ? 'Another picture' : first} note={photo ? 'It takes the place of the one above.' : why} />
      <SendPicture to={to} refresh={refresh} said="The timetable picture is saved" over={Boolean(photo)} />
    </Card>
  </>;
}
