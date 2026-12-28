import { useEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Trash2 } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import { api } from '../data/api';
import { uploadFile } from '../data/upload';
import { Button, Meter } from '../kit/basics';
import { Choices } from '../kit/Choices';
import { DateField } from '../kit/DateField';
import { TextArea, TextField } from '../kit/Field';
import { Window } from '../kit/Overlay';
import { Sure } from '../kit/Sure';
import { Upload } from '../kit/Upload';
import { fileUrl } from '../shared/files';
import { typeLook } from '../shared/lesson';
import { byLink, changes, classOf, itemForm, itemMistakes, keepsFile, KINDS, type Item, type ItemForm, type SubjectRow } from './content-rules';
import { useSave } from '../data/save';
import { digits } from './school-rules';

const PATH = '/api/super-admin/content', DOCS = ['.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx'], ENDS: Record<string, string[]> = { Video: ['.mp4', '.mov', '.webm', '.mkv'], Audio: ['.mp3', '.wav', '.m4a', '.aac', '.ogg'] };

/** One page of the chosen book as its picture in the lists of the students. */
function useCover(file: File | null) {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null), [page, setPage] = useState('1'), [picture, setPicture] = useState<{ url: string; blob: Blob } | null>(null);
  useEffect(() => {
    if (!file || !/\.pdf$/i.test(file.name)) return;
    let gone = false, mine: PDFDocumentProxy | null = null;
    void import('../kit/pdf').then(async ({ readPdf }) => { const read = await readPdf(new Uint8Array(await file.arrayBuffer())); if (gone) void read.destroy(); else setDoc(mine = read); }).catch(() => {}); // the book goes without a picture
    return () => { gone = true; void mine?.destroy(); setDoc(null); setPicture(null); setPage('1'); };
  }, [file]);
  useEffect(() => {
    if (!doc || !+page) return;
    const stop = new AbortController();
    void import('../kit/pdf').then(async ({ paint }) => { const canvas = await paint(await doc.getPage(Math.min(+page, doc.numPages)), 480, stop.signal); canvas.toBlob((blob) => { if (blob && !stop.signal.aborted) setPicture({ blob, url: URL.createObjectURL(blob) }); }, 'image/jpeg', 0.85); }).catch(() => {});
    return () => stop.abort();
  }, [doc, page]);
  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture.url); }, [picture]);
  return { pages: doc?.numPages ?? 0, page, setPage, picture };
}

export function ItemWindow({ item, subject, close }: { item?: Item; subject?: SubjectRow; close: () => void }) {
  const [before] = useState(() => itemForm(item)), [f, setForm] = useState<ItemForm>(before), [file, setFile] = useState<File | null>(null), [tried, setTried] = useState(false), [percent, setPercent] = useState<number | null>(null), [fileWrong, setFileWrong] = useState(''), stop = useRef(new AbortController()), cover = useCover(file), client = useQueryClient(), { toast } = useToast();
  const save = useSave<object, { data: Item; bookSync?: { error?: string } }>(item ? 'PUT' : 'POST', item ? `${PATH}/${item._id}` : PATH, [PATH]), gone = useSave<void>('DELETE', `${PATH}/${item?._id}`, [PATH]);
  useEffect(() => () => stop.current.abort(), []);
  const wrong = tried ? itemMistakes(f, Boolean(file) || keepsFile(item)) : {}, set = (part: Partial<ItemForm>) => setForm({ ...f, ...part }), ends = ENDS[f.type] ?? DOCS, link = byLink(f.type), busy = save.busy || percent !== null;

  async function send() {
    setTried(true); setFileWrong('');
    if (Object.keys(itemMistakes(f, Boolean(file) || keepsFile(item))).length) return;
    const body: Record<string, unknown> = item ? changes(before, f) : { type: f.type, title: f.title.trim(), description: f.description.trim(), date: f.date, chapter: f.chapter, ...(f.type === 'Video' && { module: f.module }), board: subject!.board, stateName: subject!.stateName ?? '', productCategory: subject!.productCategory ?? '', subject: subject!._id, classNumber: classOf(subject!) };
    try {
      if (file) {
        setPercent(0);
        body.fileUrl = await uploadFile(file, setPercent, stop.current.signal, { path: `${PATH}/upload-file?contentType=${f.type}`, field: 'file' });
        if (cover.picture) body.thumbnailUrl = await uploadFile(new File([cover.picture.blob], 'cover.jpg', { type: 'image/jpeg' }), () => {}, stop.current.signal, { path: `${PATH}/upload-thumbnail`, field: 'thumbnail' }).catch(() => undefined); // a book without a picture is still a book
      } else if (link && f.link.trim() !== before.link) body.fileUrl = f.link.trim();
    } catch (e) { setPercent(null); setFileWrong((e as Error).message); return; }
    setPercent(null);
    if (item && !Object.keys(body).length) return close();
    save.run(body, ({ bookSync }) => (bookSync?.error ? { title: 'Saved, but the book was not read again', description: `${bookSync.error} Open it under Book knowledge base and choose "Read again".`, variant: 'destructive' } : item ? 'Saved' : 'It is added'), ({ data }) => {
      close();
      // for a new book the server forgets the chapter, and takes it in a second step
      if (!item && f.type !== 'Video' && f.chapter) void api(`${PATH}/${data._id}`, { method: 'PUT', body: { chapter: f.chapter } }).then(() => client.invalidateQueries({ predicate: (q) => String(q.queryKey[1] ?? '').startsWith(PATH) }), () => toast({ title: 'The chapter number was not kept', description: `Open "${data.title}" and write it once more.`, variant: 'destructive' }));
    });
  }
  return (
    <Window open side onOpenChange={close} title={item ? item.title : 'New content'} note={item ? typeLook(item.type).one : undefined}
      footer={<><Button look="plain" onClick={close}>Cancel</Button><Button busy={busy} onClick={() => void send()}>{item ? 'Save' : 'Add it'}</Button></>}>
      <div className="form-grid">
        {!item && <div className="whole"><Choices short label="Kind" options={KINDS.map((value) => ({ value: value as string, title: typeLook(value).one }))} value={[f.type]} onChange={([type]) => { set({ type, link: '' }); setFile(null); }} /></div>}
        <div className="whole"><TextField label="Title" value={f.title} error={wrong.title} onChange={(e) => set({ title: e.target.value })} /></div>
        <TextField label="Chapter number" inputMode="numeric" help={item?.chapter && !before.chapter ? `Now: ${item.chapter}` : undefined} value={f.chapter} error={wrong.chapter} onChange={(e) => set({ chapter: digits(e.target.value, 3).replace(/^0+/, '') })} />
        {f.type === 'Video' ? <TextField label="Part of the chapter" inputMode="numeric" placeholder="Not needed" value={f.module} onChange={(e) => set({ module: digits(e.target.value, 3).replace(/^0+/, '') })} /> : <DateField label="Date" optional={!before.date} value={f.date} onChange={(date) => set({ date })} />}
        {link && <div className="whole"><TextField label={f.type === 'Video' ? 'Address of the video' : 'Address of the audio'} type="url" placeholder={f.type === 'Video' ? 'https://www.youtube.com/watch?v=…' : 'https://…'} value={file ? '' : f.link} disabled={Boolean(file)} error={file ? '' : wrong.link} onChange={(e) => set({ link: e.target.value })} /></div>}
        <div className="whole"><Upload label={link ? 'Or a file' : item ? 'Another file' : 'File'} accept={ends} words={link ? (f.type === 'Video' ? 'MP4, MOV or WebM' : 'MP3, WAV or M4A') : 'PDF, Word, PowerPoint or Excel'} maxMb={100} locked={busy} items={file ? [{ id: 'f', name: file.name, bytes: file.size, percent: percent ?? undefined }] : []} error={fileWrong || (link ? '' : wrong.link)} onAdd={([one]) => { setFile(one); setFileWrong(''); }} onRemove={() => setFile(null)} onError={setFileWrong} />
          {item?.fileUrl && !file && !f.link && <p className="soft"><a href={fileUrl(item.fileUrl)} target="_blank" rel="noreferrer">Open the file it has now</a>{(item.fileUrls?.length ?? 0) > 1 && `. There are ${item.fileUrls!.length} files here, this is the first. A new one takes the place of all.`}</p>}</div>
        {percent !== null && <div className="whole"><Meter value={percent} label="Sent" /></div>}
        {cover.pages > 0 && <div className="whole cover">{cover.picture && <img src={cover.picture.url} alt={`Page ${cover.page}`} />}<TextField label="Page for the cover" inputMode="numeric" help={`Of ${cover.pages} pages.`} value={cover.page} onChange={(e) => cover.setPage(digits(e.target.value, 4))} /></div>}
        <div className="whole"><TextArea label="About it" rows={2} placeholder="Not needed" value={f.description} onChange={(e) => set({ description: e.target.value })} /></div>
        {item && !link && <p className="soft whole">Is this file also in the book knowledge base? Then the server reads it again after you save.</p>}
        {item && <div className="card-actions"><Sure trigger={<Button look="quiet" icon={Trash2}>Delete</Button>} title={`Delete ${item.title}?`} note="Students and teachers do not see it any more. It is gone for good." yes="Delete" busy={gone.busy} run={(done) => gone.run(undefined, 'It is deleted', () => { done(); close(); })} /></div>}
      </div>
    </Window>
  );
}
