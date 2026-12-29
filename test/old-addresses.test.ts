// The old address goes on working after the move to one address for one kind of page (flisk-sh/.github docs/adr/0019).
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { PAGES } from '../scripts/pages.ts';

test('/new goes to /latest, which is a page', () => {
  expect(PAGES).toContain('/latest');
  expect(PAGES).not.toContain('/new');
  expect(readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8')).toContain('\n/new /latest 301\n');
});
