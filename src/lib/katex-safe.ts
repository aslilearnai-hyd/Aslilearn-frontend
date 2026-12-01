import katex from 'katex';
import { latexToReadable, prepareForKatex } from './math-segments.ts';

/**
 * Draw one maths piece with KaTeX. If KaTeX still cannot draw it, show readable text
 * ("1/2 × ___ × height") instead of raw LaTeX source or a red KaTeX error.
 * `escapeHtml` is applied to the readable fallback only (KaTeX output is already safe HTML).
 */
export function renderKatexSafe(expression: string, escapeHtml: (value: string) => string): string {
  try {
    return katex.renderToString(prepareForKatex(expression), { displayMode: false, throwOnError: true });
  } catch {
    return escapeHtml(latexToReadable(expression));
  }
}
