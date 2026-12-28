import { forwardRef, useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import { ABOVE, pageNow, wholePage } from '../lib/pages';
import { paint } from './pdf';

const MOST = 4;
export const clampZoom = (z: number, least: number) => Math.min(MOST, Math.max(least, Math.round(z * 100) / 100));

/** One page. It is painted only near the part that is on the screen, and forgotten again far from it. */
function Page({ doc, n, width, shape, near }: { doc: PDFDocumentProxy; n: number; width: number; shape: number; near: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [own, setOwn] = useState(shape), [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!near) { box.current!.replaceChildren(); return; }
    const stop = new AbortController();
    setFailed(false);
    void (async () => {
      const page = await doc.getPage(n), { width: w, height: h } = page.getViewport({ scale: 1 });
      if (stop.signal.aborted) return;
      setOwn(h / w);
      const canvas = await paint(page, width, stop.signal);
      if (!stop.signal.aborted) box.current!.replaceChildren(canvas); // the old picture stays until the sharp one is ready
    })().catch(() => { if (!stop.signal.aborted) setFailed(true); });
    return () => stop.abort();
  }, [doc, n, width, near]);
  return <div className="pdf-page" style={{ width, height: width * own }} role="img" aria-label={`Page ${n}`}><div ref={box} />{failed && <p className="soft">Page {n} cannot be shown.</p>}</div>;
}

export type PdfHandle = { go: (page: number) => void; scroll: (lines: number) => void };
/** All pages of a file, one below the other. Size 1 is the full width; `least`, told by onLeast, shows a whole page. Another size keeps the page and the line at the top. */
export const PdfPages = forwardRef<PdfHandle, { doc: PDFDocumentProxy; start: number; zoom: number; least: number; onLeast: (least: number) => void; onZoom: (zoom: number) => void; onPage: (page: number) => void }>(function PdfPages({ doc, start, zoom, least, onLeast, onZoom, onPage }, ref) {
  const box = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState({ width: 0, height: 0 }), [shape, setShape] = useState(0), [seen, setSeen] = useState<[number, number]>([start, start]);
  const pageOf = (n: number) => box.current?.children[n - 1] as HTMLElement | undefined;

  useEffect(() => { let on = true; void doc.getPage(1).then((p) => { const { width, height } = p.getViewport({ scale: 1 }); if (on) setShape(height / width); }); return () => { on = false; }; }, [doc]);
  useLayoutEffect(() => {
    const el = box.current!, measure = () => setRoom({ width: el.clientWidth, height: el.clientHeight }), watch = new ResizeObserver(measure);
    measure(); watch.observe(el); return () => watch.disconnect();
  }, []);

  // the page being read, and the part of it at the top of the screen: another size keeps both
  const place = useRef({ page: start, part: 0, across: 0.5 }), asked = useRef(start);
  const look = useCallback(() => {
    const el = box.current!, pages = [...el.children] as HTMLElement[]; if (!pages.length) return;
    const top = el.scrollTop;
    const from = pages.findIndex((q) => q.offsetTop + q.offsetHeight > top - el.clientHeight), to = pages.findIndex((q) => q.offsetTop > top + 2 * el.clientHeight);
    setSeen((old) => { const now: [number, number] = [from + 1, to < 0 ? pages.length : to]; return old[0] === now[0] && old[1] === now[1] ? old : now; });
    const now = pageNow(pages.map((q) => ({ top: q.offsetTop, height: q.offsetHeight })), top, el.clientHeight, asked.current);
    asked.current = now;
    const p = pages[now - 1]; place.current = { page: now, part: (top - p.offsetTop) / p.offsetHeight, across: (el.scrollLeft + el.clientWidth / 2) / el.scrollWidth };
    onPage(now);
  }, [onPage]);
  const go = useCallback((n: number) => { asked.current = Math.min(doc.numPages, Math.max(1, n)); const p = pageOf(asked.current); if (p) { box.current!.scrollTo({ top: p.offsetTop - ABOVE }); look(); } }, [doc, look]); // look: a page that is on the screen already moves nothing
  useImperativeHandle(ref, () => ({ go, scroll: (part) => box.current!.scrollBy({ top: box.current!.clientHeight * part }) }), [go]);

  const ready = room.width > 0 && shape > 0, begun = useRef(false);
  const fit = Math.min(room.width - 16, 1100), whole = ready ? wholePage({ width: fit, height: room.height }, shape) : 1;
  useEffect(() => onLeast(whole), [whole, onLeast]);
  const width = Math.max(1, Math.round(fit * zoom));
  useLayoutEffect(() => {
    if (!ready) return;
    if (!begun.current) { begun.current = true; go(start); return; }
    const el = box.current!, { page, part, across } = place.current, p = pageOf(page)!;
    el.scrollTop = p.offsetTop + p.offsetHeight * part; el.scrollLeft = el.scrollWidth * across - el.clientWidth / 2;
  }, [ready, width, go, look, start]);

  // two fingers, Ctrl and the wheel, and pulling a big page with the mouse
  const now = useRef(zoom); now.current = zoom;
  const low = useRef(least); low.current = least;
  useEffect(() => {
    const el = box.current!;
    let from = 0, base = 1, pull: { x: number; y: number } | null = null;
    const apart = (e: TouchEvent) => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
    const wheel = (e: WheelEvent) => { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); onZoom(clampZoom(now.current * Math.exp(-e.deltaY / 300), low.current)); };
    const touch = (e: TouchEvent) => { if (e.touches.length === 2) { from = apart(e); base = now.current; } };
    const spread = (e: TouchEvent) => { if (e.touches.length === 2 && from) { e.preventDefault(); onZoom(clampZoom(base * (apart(e) / from), low.current)); } };
    const down = (e: PointerEvent) => { if (e.pointerType === 'mouse' && e.button === 0 && e.offsetX < el.clientWidth) { pull = { x: e.clientX, y: e.clientY }; el.classList.add('is-pulled'); } };
    const move = (e: PointerEvent) => { if (!pull) return; el.scrollBy(pull.x - e.clientX, pull.y - e.clientY); pull = { x: e.clientX, y: e.clientY }; };
    const up = () => { pull = null; el.classList.remove('is-pulled'); };
    el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('touchstart', touch, { passive: true }); el.addEventListener('touchmove', spread, { passive: false });
    el.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    return () => { el.removeEventListener('wheel', wheel); el.removeEventListener('touchstart', touch); el.removeEventListener('touchmove', spread); el.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); };
  }, [onZoom]);

  return (
    <div ref={box} className="pdf-pages" tabIndex={0} role="group" aria-label="Pages of the book" onScroll={look}>
      {ready && Array.from({ length: doc.numPages }, (_, i) => <Page key={i} doc={doc} n={i + 1} width={width} shape={shape} near={i + 1 >= seen[0] && i + 1 <= seen[1]} />)}
    </div>
  );
});
