import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { saveText } from '../data/download';
import { sendFile } from '../data/upload';
import { Button } from '../kit/basics';
import { Window } from '../kit/Overlay';
import { Upload } from '../kit/Upload';
import { csv } from '../lib/text';

/** `wrong`: lines that were left out, and what to do about them. `look`: lines that are saved, but not sure. */
type Done = { said: string; wrong: string[]; advice?: string; look?: string[] };
const AGAIN = 'Correct them in the file, then send only those lines again.';

/** A table of Excel becomes many exams, questions or marks at once. Lines with a mistake are left out, and named here. */
export function FromFile<T>({ title, note, example, to, check, read, refresh, close }: {
  title: string; note: string; example?: { name: string; rows: unknown[][] }; to: { path: string; more?: Record<string, string>; maxMb?: number };
  /** A yes or no that goes along: its name on the server, and what the server gets when it is ticked and when not. */
  check?: { label: string; name: string; on: string; off: string };
  read: (answer: T) => Done; refresh: string; close: () => void;
}) {
  const [file, setFile] = useState<File | null>(null), [on, setOn] = useState(false), [error, setError] = useState(''), [percent, setPercent] = useState<number | null>(null), [done, setDone] = useState<Done | null>(null), stop = useRef(new AbortController()), client = useQueryClient(), { toast } = useToast();
  useEffect(() => { const s = stop.current = new AbortController(); return () => s.abort(); }, []);
  const send = async () => {
    if (!file) { setError('Choose a file.'); return; }
    setPercent(0); setError('');
    try {
      const result = read(await sendFile<T>(file, setPercent, stop.current.signal, { path: to.path, field: 'file', more: { ...to.more, ...(check && { [check.name]: on ? check.on : check.off }) } }));
      void client.invalidateQueries({ predicate: (q) => String(q.queryKey[1] ?? '').startsWith(refresh) });
      if (result.wrong.length || result.look?.length) setDone(result); else { toast({ title: result.said }); close(); }
    } catch (e) { if (!stop.current.signal.aborted) setError((e as Error).message); }
    setPercent(null);
  };
  return (
    <Window open onOpenChange={close} title={title} note={note} footer={done ? <Button onClick={close}>Close</Button> : <><Button look="plain" onClick={close}>Cancel</Button><Button busy={percent !== null} onClick={() => void send()}>Send the file</Button></>}>
      {done ? <div className="part"><p role="status"><b>{done.said}</b></p>{([[done.wrong, 'Left out', done.advice ?? AGAIN], [done.look ?? [], 'Saved, but check them', 'Do not send these again. Open them in the list and correct them there.']] as const).map(([lines, name, what]) => lines.length > 0 && <div key={name}><h3>{name}</h3><p className="soft">{what}</p><ul className="plain-list">{lines.map((w, i) => <li key={i}>{w}</li>)}</ul></div>)}</div>
        : <div className="part">
          <Upload label="File" accept={['.xlsx', '.xls', '.csv']} words="Excel or CSV" maxMb={to.maxMb ?? 10} locked={percent !== null} items={file ? [{ id: 'f', name: file.name, bytes: file.size, percent: percent ?? undefined }] : []} error={error} onAdd={([f]) => { setFile(f); setError(''); }} onRemove={() => setFile(null)} onError={setError} />
          {check && <label className="check"><input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />{check.label}</label>}
          {example && <Button look="quiet" icon={Download} onClick={() => saveText(csv(example.rows), example.name)}>Load an example of the file</Button>}
        </div>}
    </Window>
  );
}
