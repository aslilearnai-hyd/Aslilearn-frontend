import { useId, useState, type DragEvent } from 'react';
import { CircleAlert, CircleCheck, FileText, UploadCloud, X } from 'lucide-react';
import { IconButton, Meter } from './basics';

/** `percent`: how much is sent. Without it the file is only chosen. */
export type UploadItem = { id: string; name: string; bytes: number; percent?: number };

const size = (bytes: number) => (bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`);

/**
 * Drop or choose files. Good ones go to `onAdd`; the reason why one is refused goes to `onError`.
 * The page keeps the one message that stands here, so an old one never stays beside a new one.
 */
export function Upload({ label, hint = 'Choose a file', accept, words, maxMb, multiple, locked, items, error, onAdd, onRemove, onError }: {
  label: string;
  /** What to do, in the words of the page. */
  hint?: string;
  /** Endings with a dot, for example ['.pdf', '.docx']. */
  accept: string[];
  /** The same in plain words: 'photo, PDF or Word'. */
  words: string;
  maxMb: number; multiple?: boolean;
  /** The files are on their way for good: nothing can be changed any more. */
  locked?: boolean;
  items: UploadItem[]; error?: string; onAdd: (files: File[]) => void; onRemove: (id: string) => void; onError: (text: string) => void;
}) {
  const id = useId();
  const [over, setOver] = useState(false);

  const take = (list: FileList | null) => {
    const bad: string[] = [];
    const good = [...(list ?? [])].slice(0, multiple ? undefined : 1).filter((f) => {
      if (!accept.some((a) => f.name.toLowerCase().endsWith(a))) { bad.push(`${f.name} cannot be used. Choose a ${words} file.`); return false; }
      if (f.size > maxMb * 1048576) { bad.push(`${f.name} is ${size(f.size)}. The limit is ${maxMb} MB.`); return false; }
      return true;
    });
    if (good.length) onAdd(good);
    if (bad.length) onError(bad.join(' '));
  };
  const drop = (e: DragEvent) => { e.preventDefault(); setOver(false); if (!locked) take(e.dataTransfer.files); };

  return (
    <div className="upload">
      <label htmlFor={id} className={`drop ${over ? 'is-over' : ''}`} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
        <UploadCloud aria-hidden="true" />
        <span><b>{label}</b><small id={`${id}-hint`}>{hint}<span className="can-drop">, or drop it here</span>. {words.charAt(0).toUpperCase() + words.slice(1)}, up to {maxMb} MB.</small></span>
        <input id={id} type="file" disabled={locked} aria-invalid={error ? true : undefined} aria-describedby={`${id}-hint ${id}-error`} accept={accept.join(',')} multiple={multiple} onChange={(e) => { take(e.target.files); e.target.value = ''; }} />
      </label>
      <div id={`${id}-error`} aria-live="assertive">{error && <p className="field-error"><CircleAlert aria-hidden="true" />{error}</p>}</div>
      {items.length > 0 && (
        <ul>
          {items.map((f) => (
            <li key={f.id}>
              {f.percent === 100 ? <CircleCheck className="mark-ok" aria-hidden="true" /> : <FileText aria-hidden="true" />}
              <div>
                <p><b>{f.name}</b><small>{f.percent === undefined ? size(f.bytes) : f.percent === 100 ? `${size(f.bytes)}, sent` : `${Math.round(f.percent)}% of ${size(f.bytes)}`}</small></p>
                {f.percent !== undefined && f.percent < 100 && <Meter value={f.percent} label={`Upload of ${f.name}`} />}
              </div>
              {!locked && <IconButton icon={X} label={`Remove ${f.name}`} onClick={() => onRemove(f.id)} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
