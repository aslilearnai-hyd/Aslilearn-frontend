import { getDocument, GlobalWorkerOptions, type PDFDocumentProxy, type PDFPageProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { getPdfJsFetchUrl, normalizeContentFileUrl, shouldFetchDirectly } from '@/lib/api-config';

GlobalWorkerOptions.workerSrc = workerUrl;

/** What some files need beside the reader: decoders for scanned pages (without them such a page stays empty) and the standard fonts that are not in the file. Loaded only when a file asks. */
const EXTRAS = import.meta.glob<string>(['/node_modules/pdfjs-dist/wasm/{openjpeg,jbig2,qcms_bg}.wasm', '/node_modules/pdfjs-dist/standard_fonts/*.{pfb,ttf}'], { query: '?url', import: 'default', eager: true });
class Extras {
  async fetch({ filename }: { filename: string }) {
    const path = Object.keys(EXTRAS).find((p) => p.endsWith(`/${filename}`)), res = path && await fetch(EXTRAS[path]);
    if (!res || !res.ok) throw new Error(`${filename} is not there`);
    return new Uint8Array(await res.arrayBuffer());
  }
}

export async function readPdf(data: Uint8Array): Promise<PDFDocumentProxy> {
  const task = getDocument({ data, useSystemFonts: true, BinaryDataFactory: Extras });
  return task.promise.catch((e: unknown) => { void task.destroy(); throw e; }); // not a PDF: its worker must go too
}

/** Loads the file with the login of the person. Some textbook sites refuse our server and take only the browser of the student, without any login. */
export async function openPdf(fileUrl: string, title: string, signal: AbortSignal, onPercent: (percent: number) => void): Promise<PDFDocumentProxy> {
  const own = normalizeContentFileUrl(fileUrl), straight = () => fetch(own, { signal, credentials: 'omit' });
  let res = shouldFetchDirectly(own) ? await straight() : await fetch(getPdfJsFetchUrl(own, title), { signal, credentials: 'include' });
  if (!res.ok && /^https:/.test(own) && !new URL(own).pathname.startsWith('/uploads/')) res = await straight().catch(() => res); // our server could not get it: perhaps the browser can
  if (!res.ok || !res.body) throw new Error(`The file answered ${res.status}`);
  const all = Number(res.headers.get('content-length')), parts: Uint8Array[] = [], reader = res.body.getReader();
  let got = 0;
  for (let next = await reader.read(); !next.done; next = await reader.read()) { parts.push(next.value); got += next.value.length; if (all) onPercent(Math.min(100, (got / all) * 100)); }
  const data = new Uint8Array(await new Blob(parts as BlobPart[]).arrayBuffer());
  const doc = await readPdf(data);
  if (signal.aborted) { void doc.destroy(); signal.throwIfAborted(); }
  return doc;
}

/** Phones have little room for pictures: a bigger one stays white. */
const small = matchMedia('(pointer: coarse)').matches;
const SIDE = small ? 2048 : 4096, PIXELS = small ? 3_000_000 : 8_000_000;

/** Paints one page, `width` wide on the screen. */
export async function paint(page: PDFPageProxy, width: number, signal: AbortSignal): Promise<HTMLCanvasElement> {
  const { width: w, height: h } = page.getViewport({ scale: 1 });
  const scale = Math.min((width / w) * Math.min(devicePixelRatio, 2), SIDE / Math.max(w, h), Math.sqrt(PIXELS / (w * h)));
  const viewport = page.getViewport({ scale }), canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width); canvas.height = Math.floor(viewport.height);
  const task = page.render({ canvas, viewport });
  signal.addEventListener('abort', () => task.cancel());
  // a scanned page keeps about 35 MB of pictures: they are not needed any more, painted or not
  await task.promise.finally(() => page.cleanup());
  return canvas;
}

/** The number printed on some pages, as [page of the file, printed number]. It stands at the very top or bottom. */
export async function printedNumbers(doc: PDFDocumentProxy): Promise<[number, number][]> {
  const labels = await doc.getPageLabels().catch(() => null), first = labels?.findIndex((l) => l.trim() === '1') ?? -1;
  if (first >= 0) return [1, 2, 3].map((n) => [first + n, n]);
  const seen: [number, number][] = [];
  for (let n = Math.min(8, doc.numPages), taken = 0; n <= doc.numPages && taken < 12; n += 3, taken += 1) {
    const { items } = await (await doc.getPage(n)).getTextContent();
    const numbers = items.flatMap((i) => ('str' in i && /^\s*\d{1,3}\s*$/.test(i.str) ? [{ value: +i.str, y: +i.transform[5] }] : [])).sort((a, b) => a.y - b.y);
    for (const { value } of new Set([numbers[0], numbers[numbers.length - 1]].filter(Boolean))) seen.push([n, value]);
  }
  return seen;
}
