import { useId } from 'react';

/** Vidya's sign: a small planet with a star. */
export function VidyaOrb() {
  const id = useId().replaceAll(':', ''); // several on one page: each needs its own colours
  return (
  <svg className="orb" viewBox="0 0 120 120" fill="none" aria-hidden="true">
    <defs><radialGradient id={id} cx=".32" cy=".28" r=".72"><stop offset="0" stopColor="var(--card)" /><stop offset=".28" stopColor="var(--orb-1)" /><stop offset=".66" stopColor="var(--orb-2)" /><stop offset="1" stopColor="var(--orb-3)" /></radialGradient></defs>
    <circle cx="60" cy="60" r="46" fill={`url(#${id})`} />
    <g className="orb-ring"><ellipse cx="60" cy="60" rx="52" ry="17" transform="rotate(-24 60 60)" stroke="var(--card)" strokeWidth="2.2" opacity=".88" /></g>
    <g className="orb-ring"><ellipse cx="60" cy="60" rx="48" ry="15" transform="rotate(28 60 60)" stroke="var(--orb-4)" strokeWidth="2" opacity=".8" /></g>
    <path className="orb-star" d="M60 39l4.5 15.5L80 59l-15.5 4.5L60 79l-4.5-15.5L40 59l15.5-4.5Z" fill="var(--card)" />
  </svg>
);
}
