import { expect, test } from 'bun:test';
import COPY from '../scripts/ethics-rules.json';
import { forgetRules } from '../scripts/ethics.js';
import { allowed, readRules, type Rules } from '../scripts/gate.ts';

const rules = { ...COPY, blocked: { domains: ['bad.example'], archive: [], github: ['acme'] } } as unknown as Rules;

test('a blocked address or GitHub account leaves every list, and a similar name stays', () => {
  const things = [{ url: 'https://play.bad.example/x' }, { website_url: 'https://bad.example' }, { repo: 'Acme/tool' }, { url: 'https://notbad.example' }, { repo: 'acme-two/tool' }, {}];
  expect(allowed(things, rules)).toEqual(things.slice(3));
  expect(allowed(things)).toEqual(things);
});

test('without an answer the copy of the list is used', async () => {
  forgetRules();
  expect(await readRules((() => Promise.reject(new Error('down'))) as unknown as typeof fetch)).toEqual(COPY);
});
