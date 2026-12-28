const LONGEST_MS = 3_000;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** After signing in: the dark side of this page becomes the menu of the portal.
    A copy of it stays on top while the portal loads, shrinks to the size of the menu, and goes.
    Not made with startViewTransition: that ended the whole page in WebKit (27 Dec 2026, `enter.mjs`). */
export function enter(open: () => void) {
  const side = document.querySelector<HTMLElement>('.login-side');
  if (!side || matchMedia('(max-width: 767px), (prefers-reduced-motion: reduce)').matches) { open(); return; }
  const { left, top, width, height } = side.getBoundingClientRect(), copy = side.cloneNode(true) as HTMLElement;
  copy.classList.add('login-leaving');
  copy.setAttribute('aria-hidden', 'true');
  Object.assign(copy.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` });
  document.body.append(copy);
  open();
  void shrink(copy, width).finally(() => copy.remove());
}

async function shrink(copy: HTMLElement, width: number) {
  let menu: HTMLElement | null = null;
  for (const start = Date.now(); !(menu = document.querySelector('.menu')) && Date.now() - start < LONGEST_MS;) await wait(16);
  if (!menu) return;
  for (const part of copy.children) part.animate({ opacity: 0 }, { duration: 160, fill: 'forwards' }); // the words leave first
  // cut from the right, not made narrower: the words must not wrap again
  copy.animate({ clipPath: ['inset(0 0 0 0 round 1.375rem)', `inset(0 ${width - menu.offsetWidth}px 0 0 round 1.375rem)`] }, { duration: 460, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' });
  await copy.animate({ opacity: [1, 1, 0] }, { duration: 520, fill: 'forwards' }).finished;
}
