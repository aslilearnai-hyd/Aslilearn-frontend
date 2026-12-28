import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { useOneFile } from '../data/one-file';
import { trouble } from '../data/trouble';
import type { Place } from '../data/upload';
import { Button } from '../kit/basics';
import { Sure } from '../kit/Sure';
import { Upload } from '../kit/Upload';

/** Without HEIC: Chrome and Firefox cannot show it. An iPhone sends JPG when HEIC is not asked for. */
const KINDS = ['.jpg', '.jpeg', '.png', '.webp', '.gif'], MAX_MB = 12;

/** Choose a picture of a timetable and send it. The server puts it in the place of the old one. */
export function SendPicture({ to, refresh, said, over }: { to: Place; refresh: string; said: string; /** There is one already: ask first. */ over: boolean }) {
  const one = useOneFile(to), { toast } = useToast(), client = useQueryClient(), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const send = async (done?: () => void) => {
    if (!one.file) { setError('Choose a picture first.'); return; }
    setBusy(true);
    try {
      if (!await one.send(one.file)) return;
      done?.();
      await client.invalidateQueries({ predicate: (q) => String(q.queryKey[1] ?? '').startsWith(refresh) });
      one.choose(); toast({ title: said });
    } catch (e) { toast({ ...trouble(e as Error), variant: 'destructive' }); } finally { setBusy(false); }
  };
  return <>
    <Upload label="Picture of the timetable" accept={KINDS} words="photo" maxMb={MAX_MB} locked={busy} error={error} items={one.items}
      onAdd={([f]) => { setError(''); one.choose(f); }} onRemove={() => one.choose()} onError={setError} />
    <div className="card-actions">{over && one.file
      ? <Sure trigger={<Button busy={busy}>Save the picture</Button>} title="Replace the picture?" note="The old one is deleted at once." yes="Replace" busy={busy} run={(done) => void send(done)} />
      : <Button busy={busy} onClick={() => void send()}>Save the picture</Button>}</div>
  </>;
}
