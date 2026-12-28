import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight, Maximize, Minimize, Minus, Plus } from 'lucide-react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { Link, Redirect, useSearch } from 'wouter';
import { getProtectedFileOpenUrl, isAllowedPdfReaderFileUrl } from '@/lib/api-config';
import { useUser } from '../data/session';
import { Button, buttonClass, Card, IconButton, Meter } from '../kit/basics';
import { clampZoom, PdfPages, type PdfHandle } from '../kit/PdfPages';
import { openPdf, printedNumbers } from '../kit/pdf';
import { Empty, Failed, Loading } from '../kit/States';
import { bookPages, lessonTitle, type Content } from './lesson';
import { bookPage, rememberStop } from './resume';
import './learn.css';

/** Back to where the reader came from; opened in a new tab there is nothing behind. */
function Back() {
  return history.length > 1
    ? <IconButton icon={ArrowLeft} label="Back" onClick={() => history.back()} />
    : <Link href="/learning-paths" className="icon-btn" aria-label="All subjects"><ArrowLeft aria-hidden="true" /></Link>;
}

function PageBox({ page, pages, onGo }: { page: number; pages: number; onGo: (page: number) => void }) {
  const [text, setText] = useState<string>();
  const go = () => { const n = Number(text); if (text && Number.isFinite(n)) onGo(Math.round(n)); setText(undefined); };
  return (
    <form className="book-page" onSubmit={(e) => { e.preventDefault(); go(); }}>
      <input className="box" inputMode="numeric" aria-label={`Page, of ${pages}`} value={text ?? page} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value.replace(/\D/g, ''))} onBlur={go} />
      <span aria-hidden="true">of {pages}</span>
    </form>
  );
}

function Reader({ file: given, title, lesson, end }: { file: string; title: string; lesson?: Content; end?: ReactNode }) {
  const [file] = useState(given); // a new signature in the address must not load the book again
  const user = useUser();
  const [doc, setDoc] = useState<PDFDocumentProxy>(), [percent, setPercent] = useState(0), [failed, setFailed] = useState(false), [attempt, setAttempt] = useState(0);
  const [start] = useState(() => (lesson ? bookPage(user._id, lesson._id) : 1));
  const [page, setPage] = useState(start), [zoom, setZoom] = useState(1), [least, setLeast] = useState(1), [before, setBefore] = useState<number | null>(null);
  const [full, setFull] = useState(false), box = useRef<HTMLDivElement>(null), pages = useRef<PdfHandle>(null);

  useEffect(() => { document.title = `${title}, AsliLearn.ai`; }, [title]);
  useEffect(() => {
    const stop = new AbortController(); let own: PDFDocumentProxy | undefined;
    setFailed(false); setPercent(0);
    openPdf(file, title, stop.signal, setPercent)
      .then((d) => { own = d; setDoc(d); void printedNumbers(d).then((seen) => { if (!stop.signal.aborted) setBefore(bookPages(seen)); }).catch(() => null); }, () => { if (!stop.signal.aborted) setFailed(true); });
    return () => { stop.abort(); void own?.destroy(); setDoc(undefined); };
  }, [file, title, attempt]);
  useEffect(() => { if (doc && lesson) rememberStop(user._id, { id: lesson._id, subject: lesson.subject?._id, page, pages: doc.numPages }); }, [doc, lesson, page, user._id]);
  useEffect(() => { const change = () => setFull(Boolean(document.fullscreenElement)); document.addEventListener('fullscreenchange', change); return () => document.removeEventListener('fullscreenchange', change); }, []);

  const go = useCallback((n: number) => pages.current?.go(n), []);
  const size = useCallback((step: number) => setZoom((z) => clampZoom(z + step, least)), [least]);
  useEffect(() => {
    const press = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey || !doc) return;
      const onButton = (e.target as HTMLElement).closest?.('button, a');
      const does: Record<string, () => void> = {
        ArrowRight: () => go(page + 1), ArrowLeft: () => go(page - 1), Home: () => go(1), End: () => go(doc.numPages),
        PageDown: () => pages.current?.scroll(0.9), PageUp: () => pages.current?.scroll(-0.9), ArrowDown: () => pages.current?.scroll(0.15), ArrowUp: () => pages.current?.scroll(-0.15),
        '+': () => size(0.25), '=': () => size(0.25), '-': () => size(-0.25), 0: () => setZoom(1), ...(!onButton && { ' ': () => pages.current?.scroll(e.shiftKey ? -0.9 : 0.9) }),
      };
      if (does[e.key]) { e.preventDefault(); does[e.key](); }
    };
    window.addEventListener('keydown', press); return () => window.removeEventListener('keydown', press);
  }, [doc, page, go, size]);

  const href = getProtectedFileOpenUrl(file, title), printed = before !== null && before > 0 && page > before ? `Page ${page - before} in the printed book` : lesson?.subject?.name;
  return (
    <div ref={box} className="book">
      <header className="book-bar">
        <Back />
        <div className="book-name"><h1>{title}</h1>{printed && <p className="soft">{printed}</p>}</div>
        {doc && <div className="book-tools">
          <span className="book-turn"><IconButton icon={ChevronLeft} label="Page before" disabled={page <= 1} onClick={() => go(page - 1)} /><PageBox page={page} pages={doc.numPages} onGo={go} /><IconButton icon={ChevronRight} label="Next page" disabled={page >= doc.numPages} onClick={() => go(page + 1)} /></span>
          <span className="book-size"><IconButton icon={Minus} label="Smaller" disabled={zoom <= least} onClick={() => size(-0.25)} /><Button look="quiet" small aria-label={`Size ${Math.round(zoom * 100)}%. Back to the width of the screen`} onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</Button><IconButton icon={Plus} label="Bigger" disabled={zoom >= 4} onClick={() => size(0.25)} /></span>
          {document.fullscreenEnabled && <IconButton icon={full ? Minimize : Maximize} label={full ? 'Leave full screen' : 'Full screen'} onClick={() => void (full ? document.exitFullscreen() : box.current!.requestFullscreen())} />}
        </div>}
        {end}
      </header>
      {doc ? <PdfPages ref={pages} doc={doc} start={start} zoom={zoom} least={least} onLeast={setLeast} onZoom={setZoom} onPage={setPage} />
        : <div className="book-wait"><Card>{failed
            ? <><Failed what="The book" onRetry={() => setAttempt(attempt + 1)} />{href && <p className="book-else"><a className={buttonClass('quiet')} href={href} target="_blank" rel="noopener noreferrer">Open in a new tab<ArrowUpRight aria-hidden="true" /></a></p>}</>
            : <><Loading rows={2} label="Loading the book" /><p className="soft" aria-hidden="true">Loading the book{percent > 0 && `, ${Math.round(percent)}%`}</p><Meter value={percent} label="Loading the book" /></>}</Card></div>}
    </div>
  );
}

/**
 * `?lesson=` a book of the library. `?file=&title=` the old kind of address, still in saved links and in other parts of the app.
 * `lesson`: undefined while loading, null when it is gone. `place`: the page that shows a lesson. `end`: what stands last in the bar.
 */
export default function BookReader({ lesson, failed, retry, place, end, giver = 'Your school' }: { lesson: Content | null | undefined; failed: boolean; retry: () => void; place: (l: Content) => string; end?: (l: Content) => ReactNode; /** Who puts the books in. */ giver?: string }) {
  const query = new URLSearchParams(useSearch()), file = query.get('file')?.trim() ?? '';
  const says = (what: 'gone' | 'failed' | 'wait') => (
    <div className="book-wait"><Card>{what === 'failed' ? <Failed what="The book" onRetry={retry} /> : what === 'wait' ? <Loading label="Loading the book" />
      : <Empty picture="books" title="This book cannot be opened" text={`${giver} may have removed it.`}><Link href="/learning-paths" className={buttonClass('plain')}>All subjects</Link></Empty>}</Card></div>
  );
  if (!query.get('lesson')) return isAllowedPdfReaderFileUrl(file) ? <Reader key={file} file={file} title={query.get('title')?.trim() || 'Textbook'} /> : says('gone');
  if (failed) return says('failed');
  if (lesson === undefined) return says('wait');
  if (!lesson) return says('gone');
  const to = place(lesson);
  return to.startsWith('/pdf-reader') ? <Reader key={lesson._id} file={lesson.fileUrl!} title={lessonTitle(lesson)} lesson={lesson} end={end?.(lesson)} /> : <Redirect to={to} replace />;
}
