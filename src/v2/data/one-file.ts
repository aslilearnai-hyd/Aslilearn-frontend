import { useRef, useState } from 'react';
import type { UploadItem } from '../kit/Upload';
import { uploadFile, type Place } from './upload';

/** One chosen file that is sent when the form is saved. Another file, or none, stops the old one; a file that has arrived is not sent twice. `to`: where it goes, when not to the common place. */
export function useOneFile(to?: Place) {
  const [file, setFile] = useState<File>(), [percent, setPercent] = useState<number>();
  const run = useRef<AbortController>(), sent = useRef<{ file: File; link: string }>();
  return {
    file,
    items: (file ? [{ id: file.name, name: file.name, bytes: file.size, percent }] : []) satisfies UploadItem[],
    choose: (f?: File) => { run.current?.abort(); setPercent(undefined); setFile(f); },
    /** Its address on the server. Nothing when it was stopped: then nothing may be saved. */
    send: async (one: File) => {
      const { signal } = run.current = new AbortController();
      setPercent(0);
      try {
        if (sent.current?.file !== one) {
          const link = await uploadFile(one, setPercent, signal, to);
          if (signal.aborted) return undefined;
          sent.current = { file: one, link };
        }
        setPercent(100);
        return sent.current.link;
      } catch (e) {
        if (signal.aborted) return undefined;
        setPercent(undefined);
        throw e;
      }
    },
    /** It arrived, but the form was not saved. */
    failed: () => setPercent(undefined),
  };
}
