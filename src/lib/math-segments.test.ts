// Run: node --test src/lib/math-segments.test.ts  (Node >= 22.18 strips types)
import test from 'node:test';
import assert from 'node:assert/strict';
import katex from 'katex';
import { splitMathSegments, mathToReadableText, escapeBlankRuns } from './math-segments.ts';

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
