// The answers in the menu come from the files that the screens read.
import { expect, test } from 'bun:test';
import { NO_STARS } from '../scripts/stars.ts';
import { graphOf } from '../src/way.ts';
import { signalsOf, withSignals } from '../src/menu.ts';
import portal, { ROWS } from '../portal.config.tsx';
import { findScreen, menuPaths } from '../kit/config.ts';

const graph = graphOf({ made: '2026-12-28T00:00:00Z', links: [], nodes: { home: { t: 'Home', w: 'home' }, play: { t: 'Play', w: 'play', n: 1200 }, 'build-agents': { t: 'AI agents', w: 'build' } } });

test('no file, no words', () => {
  expect(signalsOf({})).toEqual({});
  expect(Object.values(signalsOf({ graph, stars: NO_STARS })).filter(Boolean)).toEqual([{ text: '1,200', tone: 'quiet' }]);
});

test('the race says who leads', () => {
  const stars = { ...NO_STARS, days: Array.from({ length: 7 }, (_, i) => `2026-12-2${i}`), kinds: { 'build-agents': [1, 1, 1, 1, 1, 1, 1] } };
  expect(signalsOf({ graph, stars })['/race']).toEqual({ text: 'AI agents', tone: 'quiet' });
});

test('every row leads to a screen, and keeps its picture next to its answer', () => {
  for (const to of menuPaths(ROWS)) expect([to, Boolean(findScreen(portal.screens, to))]).toEqual([to, true]);
  const row = withSignals(ROWS, { '/latest': { text: '3 this month' } }).flatMap((s) => s.items).find((i) => i.to === '/latest');
  expect(row).toMatchObject({ picture: 'studio', signal: { text: '3 this month' } });
});
