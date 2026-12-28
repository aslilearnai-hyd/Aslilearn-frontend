import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stripMarkdownSyntax } from './strip-markdown-syntax.ts';

test('a blank to fill in stays, bold text loses its marks', () => {
  assert.equal(stripMarkdownSyntax('Friction acts in the ______ direction, ___ always.'), 'Friction acts in the ______ direction, ___ always.');
  assert.equal(stripMarkdownSyntax('__Drag__ is **friction** in __air__'), 'Drag is friction in air');
});
