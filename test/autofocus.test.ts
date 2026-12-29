// A visitor can type as soon as the page opens. One input a page, or the page would jump.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

test('the search box of the first page has the cursor when the page opens', () => {
  expect(readFileSync(new URL('../src/pages/Map.tsx', import.meta.url), 'utf8')).toMatch(/<Ask [^\n]*hasAutoFocus=\{id === 'home'\} \/>/);
});
