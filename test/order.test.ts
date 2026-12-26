// A sort without an order compares numbers as text, so 10 comes before 9. Everywhere in our own code the order is said.
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { Glob } from 'bun';

test('every sort says in which order', () => {
  const files = [...new Glob('{src,scripts}/**/*.{ts,tsx}').scanSync('.')];
  expect(files.length).toBeGreaterThan(10);
  expect(files.filter((f) => /\.(sort|toSorted)\(\)/.test(readFileSync(f, 'utf8')))).toEqual([]);
});
