// Run: node --test src/lib/math-segments.test.ts  (Node >= 22.18 strips types)
import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { splitMathSegments, mathToReadableText, escapeBlankRuns, latexToReadable, prepareForKatex } from './math-segments.ts';
import { renderKatexSafe } from './katex-safe.ts';

const maths = (text: string) => splitMathSegments(text).filter((p) => p.math).map((p) => p.value);
const plain = (text: string) => splitMathSegments(text).filter((p) => !p.math).map((p) => p.value).join('');

test('delimited maths in every style, including maths that wraps a line', () => {
  assert.deepEqual(maths('Find $\\frac{3}{4}$ of 20'), ['\\frac{3}{4}']);
  assert.deepEqual(maths('Area $$\\pi r^2$$ here'), ['\\pi r^2']);
  assert.deepEqual(maths('Value \\(x+1\\) and \\[y=2\\]'), ['x+1', 'y=2']);
  assert.deepEqual(maths('Simplify $\\frac{a}{b} +\n\\frac{c}{d}$ now'), ['\\frac{a}{b} + \\frac{c}{d}']);
});

test('bare LaTeX with no delimiters is rendered as maths, not raw text', () => {
  assert.deepEqual(maths('What is \\frac{3}{4} of 20?'), ['\\frac{3}{4}']);
  assert.deepEqual(maths('Find \\sqrt{144} quickly'), ['\\sqrt{144}']);
  assert.deepEqual(maths('Compute 2\\times 3 = 6'), ['2\\times 3 = 6']);
  assert.deepEqual(maths('Add \\frac{1}{2} + \\frac{1}{3}'), ['\\frac{1}{2} + \\frac{1}{3}']);
  assert.equal(plain('Find \\sqrt{144} quickly'), 'Find  quickly');
});

test('stray dollar signs disappear but money stays', () => {
  assert.equal(plain('The answer is 5$ units'), 'The answer is 5 units');
  assert.equal(plain('Costs $5 and $10 each'), 'Costs $5 and $10 each');
  assert.deepEqual(maths('Costs $5 and $10 each'), []);
  assert.equal(plain('Escaped \\$ sign'), 'Escaped $ sign');
});

test('a blank line ends an unclosed $ instead of swallowing the paragraph', () => {
  const parts = splitMathSegments('Start $x + 1\n\nNext paragraph $y$');
  assert.deepEqual(parts.filter((p) => p.math).map((p) => p.value), ['y']);
  assert.ok(!parts.some((p) => !p.math && p.value.includes('$')));
});

test('readable text for PDFs that cannot draw KaTeX', () => {
  assert.equal(mathToReadableText('Find $\\frac{3}{4}$ of $\\sqrt{144}$'), 'Find 3/4 of √144');
  assert.equal(mathToReadableText('Area $\\pi r^{2}$'), 'Area π r²');
  assert.equal(mathToReadableText('$\\frac{x+1}{2} \\times 3$'), '(x+1)/2 × 3');
});

// A fill-in-the-blank inside a formula: "$\frac{1}{2} \times ___ \times h$". KaTeX reads "___" as a
// triple subscript and fails, and the viewer then prints the raw LaTeX source.
const katexFails = (expression: string) => /katex-error/.test(katex.renderToString(expression, { throwOnError: false }));

test('a blank inside maths no longer breaks KaTeX', () => {
  const blankMath = String.raw`\frac{1}{2} \times ___ \times height`;
  assert.equal(katexFails(blankMath), true, 'precondition: the raw blank is what breaks KaTeX');
  assert.equal(katexFails(escapeBlankRuns(blankMath)), false);
  assert.equal(katexFails(escapeBlankRuns(String.raw`\frac{1}{2} \times \text{___} \times h`)), false);
  assert.equal(katexFails(escapeBlankRuns('x = ____ + 3')), false);
});

test('escapeBlankRuns leaves real subscripts and already-escaped blanks alone', () => {
  assert.equal(escapeBlankRuns('x_1 + y_{23} + a_n'), 'x_1 + y_{23} + a_n');
  assert.equal(escapeBlankRuns(String.raw`\frac{1}{2} \times \_\_\_`), String.raw`\frac{1}{2} \times \_\_\_`);
  assert.equal(escapeBlankRuns(String.raw`2 \times ___`), String.raw`2 \times \_\_\_`);
  assert.equal(escapeBlankRuns('plain text'), 'plain text');
});

test('the blank question from a real worksheet splits into maths that renders', () => {
  const q = String.raw`The area of a triangle with base $b$ and height $h$ is given by the formula $\frac{1}{2} \times ___ \times height$.`;
  const parts = splitMathSegments(q).filter((p) => p.math).map((p) => p.value);
  assert.equal(parts.length, 3);
  assert.ok(parts.some((v) => katexFails(v)), 'precondition: the raw formula fails');
  assert.ok(parts.every((v) => !katexFails(escapeBlankRuns(v))));
});

// ---- Safety net: whatever the AI writes, the page never prints raw LaTeX ----

test('a % inside maths no longer cuts off the rest of the formula', () => {
  const pct = String.raw`25% \text{ of } 200`;
  const drawn = (expr: string) => katex.renderToString(expr, { throwOnError: false }).replace(/<annotation[\s\S]*?<\/annotation>/g, '');
  assert.ok(!drawn(pct).includes('200'), 'precondition: raw % hides the text after it');
  assert.ok(drawn(prepareForKatex(pct)).includes('200'));
  assert.ok(!/katex-error/.test(drawn(prepareForKatex(pct))));
});

test('align* works in inline maths by becoming aligned', () => {
  const eq = String.raw`\begin{align*} a &= b \\ c &= d \end{align*}`;
  assert.equal(katexFails(eq), true, 'precondition: align* fails in inline maths');
  assert.equal(katexFails(prepareForKatex(eq)), false);
});

test('prepareForKatex leaves already-escaped percent and normal maths alone', () => {
  assert.equal(prepareForKatex(String.raw`50\% of x`), String.raw`50\% of x`);
  assert.equal(prepareForKatex(String.raw`\frac{1}{2} + x_1`), String.raw`\frac{1}{2} + x_1`);
});

test('readable fallback never shows LaTeX commands or braces', () => {
  const exact: Array<[string, string]> = [
    [String.raw`\frac{1}{2} \times ___ \times height`, '1/2 × ___ × height'],
    [String.raw`a_1, a_2, \dots, a_n`, 'a_1, a_2, …, a_n'],
    [String.raw`\Delta ABC \cong \Delta ADC`, 'Δ ABC ≅ Δ ADC'],
    [String.raw`x = 1 \implies y = 2`, 'x = 1 ⇒ y = 2'],
    [String.raw`\sin x + \log y`, 'sin x + log y'],
  ];
  for (const [input, expected] of exact) assert.equal(latexToReadable(input), expected, input);
  // Commands we do not know keep their name (as before) and never leave a backslash or brace behind.
  for (const input of [String.raw`\frac{1}{2`, String.raw`\begin{align*} a &= b \\ c &= d \end{align*}`, String.raw`\unknowncmd{x}{y}`, String.raw`\ce{H2O}`, String.raw`\SI{5}{m/s}`, String.raw`\cancelto{0}{x}`]) {
    const out = latexToReadable(input);
    assert.ok(!/[\\{}]/.test(out) && !/begin|align/.test(out), `${input} -> ${out}`);
    assert.ok(out.trim().length > 0, `${input} -> empty`);
  }
});

test('renderKatexSafe: every known failing shape draws maths or readable text, never a KaTeX error', () => {
  const shapes = [
    String.raw`\frac{1}{2} \times ___ \times height`,
    String.raw`\frac{\pi d^2}{___}`,
    String.raw`25% \text{ of } 200`,
    String.raw`\begin{align*} a &= b \\ c &= d \end{align*}`,
    String.raw`\cancelto{0}{x}`,
    String.raw`\SI{5}{m/s}`,
    String.raw`\frac{1}{2`,
    String.raw`\ce{H2O}`,
  ];
  for (const s of shapes) {
    const html = renderKatexSafe(s, (v) => v);
    assert.ok(!/katex-error/.test(html), s);
    const visible = html.replace(/<annotation[\s\S]*?<\/annotation>/g, '');
    assert.ok(!/\\(?:frac|times|text|cancelto|SI|ce|begin|end)\b/.test(visible), `${s} -> raw LaTeX in output`);
  }
  assert.ok(renderKatexSafe(String.raw`x^2 + y_1`, (v) => v).includes('katex'));
});
