import { useState, type ReactNode } from 'react';
import { Download } from 'lucide-react';
import { saveText } from '../data/download';
import { Button } from '../kit/basics';
import { Upload } from '../kit/Upload';
import { tableOf } from '../lib/table-file';
import { csv, plural } from '../lib/text';
import { DoMany } from './DoMany';
import type { FileLook } from './table-rules';

/**
 * Many people from a table. It is read here first, so nothing is sent that the server would guess at or drop without a word.
 * `free`: seats, or nothing without a limit. `found`: more words about the lines that can be added.
 */
export function PeopleFile<T extends { line: number; fullName: string }>({ who, example, look, free, work, refresh, close, found: words }: {
  who: string; example: string[][]; look: (rows: string[][]) => FileLook<T> | string; free?: number; work: (item: T) => Promise<unknown>;
  refresh: string[]; close: () => void; found?: (ready: T[]) => ReactNode;
}) {
  const [file, setFile] = useState<File>(), [error, setError] = useState(''), [found, setFound] = useState<FileLook<T>>();
  const read = async (f: File) => {
    setFile(f); setError(''); setFound(undefined);
    const result = await tableOf(f).then(look, () => 'This file cannot be read. Save it as CSV and try again.');
    if (typeof result === 'string') setError(result); else setFound(result);
  };
  const ready = found?.ready ?? [], many = free !== undefined && ready.length > free;
  return (
    <DoMany side title={`${who[0].toUpperCase()}${who.slice(1)}s from a file`}
      note={`One line for each ${who}. Nothing is saved before you have seen what the file holds.`}
      yes={ready.length ? `Add ${plural(ready.length, who)}` : `Add the ${who}s`} items={ready} ready={!many} name={(s) => `Line ${s.line}, ${s.fullName}`}
      work={work} refresh={refresh} said={(n) => `${plural(n, who)} added`} close={close}>
      <div className="part">
        <Upload label="File" accept={['.csv', '.xlsx']} words="CSV or Excel" maxMb={10} items={file ? [{ id: 'f', name: file.name, bytes: file.size }] : []}
          error={error}
          onAdd={([f]) => void read(f)} onRemove={() => { setFile(undefined); setFound(undefined); setError(''); }} onError={setError} />
        <Button look="quiet" icon={Download} onClick={() => saveText(csv(example), `${who}s-example.csv`)}>Load an example of the file</Button>
      </div>
      {found && <div className="part" role="status">
        <p><b>{plural(ready.length, who)} can be added.</b></p>
        {ready.length > 0 && words?.(ready)}
        {many && <p className="problem">There are only {plural(free, 'free seat')}. Take lines out of the file, or ask AsliLearn for more seats.</p>}
        {found.wrong.length > 0 && <><p><b>{plural(found.wrong.length, 'line')} will be left out:</b></p>
          <ul className="plain-list">{found.wrong.map((w) => <li key={w.line}>Line {w.line}{w.name && `, ${w.name}`}: {w.why}</li>)}</ul></>}
      </div>}
    </DoMany>
  );
}
