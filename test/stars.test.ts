// Stars from Ranker, the race and the tables (scripts/stars.ts, src/rise.ts, docs/adr/0005).
import { expect, test } from 'bun:test';
import type { MapFile } from '../scripts/map.ts';
import { firstRealDay, newest, NO_STARS, readLines, readStars } from '../scripts/stars.ts';
import { months } from '../src/pages/New.tsx';
import { change, csv, gained, gainedBefore, headline, kindsOf, laps, rowsOf, saysOf, short, starChanges, tables, trackOf } from '../src/rise.ts';
import { fileOf, seek, trackFor } from '../src/seek.ts';
import { graphOf } from '../src/way.ts';

const node = (t: string) => ({ t, w: 'build' as const });
const map: MapFile = { made: '2026-12-26T00:00:00Z', links: [], nodes: { 'build-agents': node('AI agents'), 'build-agents-mcp': node('MCP servers'), 'build-agents-skills': node('Skills'), 'build-apps': node('Apps'), 'build-apps-work': node('Notes and work'), 'tool-acme--kit': node('kit') } };
const days = Array.from({ length: 21 }, (_, i) => new Date(Date.UTC(2026, 11, 6 + i)).toISOString().slice(0, 10));
const flat = (a: number, b: number, c: number) => [a, b, c].flatMap((n) => Array<number>(7).fill(n));
const product = { repo: 'acme/kit', name: 'kit', kind: 'agents/mcp', stars: 900, day: 5, week: 50, month: 300, line: [600, 900] };
const raw = { days, kinds: { 'agents/mcp': { gain: flat(1, 1, 5) }, 'agents/skills': { gain: flat(1, 2, 1) }, 'apps/work': { gain: flat(9, 4, 4) }, 'gone/kind': { gain: flat(9, 9, 9) } }, products: [product, { ...product, repo: 'x/free-porn', name: 'free-porn' }, { ...product, repo: 'javascript:alert(1)' }, { ...product, week: -4 }, { ...product, repo: 'b/unknown', name: 'unknown', kind: undefined, week: 80 }] };
const stars = readStars(raw, map);

test('a wide kind is the sum of its parts, and what the map does not know is left out', () => {
  expect(Object.keys(stars.kinds).sort()).toEqual(['build-agents', 'build-agents-mcp', 'build-agents-skills', 'build-apps', 'build-apps-work']);
  expect(stars.kinds['build-agents']?.at(-1)).toBe(6);
  expect(stars.products.map((p) => [p.name, p.id, p.kind, p.at])).toEqual([['kit', 'tool-acme--kit', 'build-agents-mcp', 'https://ranker.flisk.si/acme/kit'], ['unknown', undefined, undefined, 'https://ranker.flisk.si/b/unknown']]);
});

test('days from before Ranker counted are cut off, a quiet day in between is not', () => {
  expect(firstRealDay([0, 3, 0, 1, 80, 90, 5, 85])).toBe(4);
  expect(firstRealDay([])).toBe(0);
  expect(firstRealDay([0, 0])).toBe(0);
  const late = readStars({ ...raw, kinds: { 'agents/mcp': { gain: [...Array<number>(12).fill(0), 2, ...Array<number>(8).fill(500)] } } }, map);
  expect([late.days.length, late.days[0], late.kinds['build-agents']?.length]).toEqual([8, days[13], 8]);
  expect(laps(late)).toHaveLength(1);
});

test('an answer that is not one gives no stars', () => {
  for (const bad of [null, 'x', {}, { days: ['yesterday'] }, { error: 'Not worked out yet.' }]) expect(readStars(bad, map)).toEqual(NO_STARS);
  expect(readStars({ days, kinds: { 'agents/mcp': { gain: [1, 2] } } }, map).kinds).toEqual({});
});

test('the race has a place for every kind in every week, and says it in words', () => {
  const all = laps(stars), name = (id: string) => map.nodes[id]?.t ?? id;
  expect(all.map((l) => l.places)).toEqual([{ 'build-apps': 1, 'build-agents': 2 }, { 'build-apps': 1, 'build-agents': 2 }, { 'build-agents': 1, 'build-apps': 2 }]);
  expect(all.at(-1)?.at).toBe('Dec 26');
  expect(headline(all, 2, name)).toEqual({ title: 'AI agents take the lead', text: 'They gained 42 GitHub stars this week. Apps came next with 28.' });
  expect(headline(all, 1, name)?.title).toBe('Apps stay first');
  expect(headline([], -1, name)).toBeNull();
  expect(laps(NO_STARS)).toEqual([]);
});

test('kinds are compared with the same time before', () => {
  expect(kindsOf(stars, 'week', false).map((k) => [k.id, k.gain, k.before])).toEqual([['build-agents-mcp', 35, 7], ['build-apps-work', 28, 28], ['build-agents-skills', 7, 14]]);
  expect(starChanges(stars).up.map((c) => c.id)).toEqual(['build-agents-mcp']);
  expect(starChanges(stars).down.map((c) => c.id)).toEqual(['build-agents-skills']);
  expect([change(35, 7), change(7, 14), change(5, 0), change(0, 0), change(9000, 1)]).toEqual(['+400%', '-50%', 'new', '0%', 'over 10x']);
  expect([short(999), short(1200), short(24758), short(2_100_000)]).toEqual(['999', '1.2k', '25k', '2.1M']);
  // Not enough days to know the month before, so nothing is said about it.
  expect(kindsOf(stars, 'month', false)[0]?.before).toBeUndefined();
});

test('a downloaded table opens as text and never as a formula', () => {
  expect(csv([['=HYPERLINK("x")', 'a,b', 7]])).toBe('"\'=HYPERLINK(""x"")","a,b",7\r\n');
  const files = tables(stars, (id) => map.nodes[id]?.t ?? id);
  expect(Object.keys(files)).toHaveLength(8);
  expect(files['products-week.csv']?.split('\r\n')[1]).toStartWith('unknown,');
});

test('what is new comes newest first and falls in its month', () => {
  const nodes = { 'game-a': { t: 'A', w: 'play' as const, s: '2026-12-02' }, 'film-b': { t: 'B', w: 'watch' as const, s: '2026-01-31' }, 'tool-c': { t: 'C', w: 'build' as const }, 'play-x': { t: 'X', w: 'play' as const, s: '2026-12-09' } };
  const things = newest({ ...map, nodes });
  expect(things).toEqual([{ id: 'game-a', day: '2026-12-02' }, { id: 'film-b', day: '2026-01-31' }]);
  const rows = months(things, '2026-12-31T23:00:00Z');
  expect(rows).toHaveLength(12);
  expect(rows[0]).toEqual({ at: 'Jan', film: 1, game: 0, site: 0 } as object as (typeof rows)[number]);
  expect(rows[11]).toEqual({ at: 'Dec', film: 0, game: 1, site: 0 } as object as (typeof rows)[number]);
});

const steady = (n: number, v: number) => Array<number>(n).fill(v);
test('a day, a week, a month and a year of the same thing', () => {
  const t = trackOf([...steady(33, 1), ...steady(7, 2)]);
  expect([t.d.length, t.w]).toEqual([30, [7, 7, 7, 7, 14]]);
  expect((['day', 'week', 'month', 'year'] as const).map((p) => gained(t, p))).toEqual([2, 14, 37, 42]);
  expect([gainedBefore(t, 'day'), gainedBefore(t, 'week'), gainedBefore(t, 'month'), gainedBefore({ d: [1, 2, 3], w: [] }, 'week')]).toEqual([2, 7, undefined, undefined]);
  expect(rowsOf({ a: t }, 'day', '2026-12-26')).toEqual([{ at: 'The day before', a: 2 }, { at: 'Dec 26', a: 2 }]);
  expect(rowsOf({ a: t }, 'week', '2026-12-26')).toHaveLength(7);
  expect(rowsOf({ a: t }, 'year', '2026-12-26').map((r) => r.at)).toEqual(['Nov 28', 'Dec 5', 'Dec 12', 'Dec 19', 'Dec 26']);
  // Something newer has a gap before it, not a zero.
  expect(rowsOf({ a: t, b: { d: [9], w: [] } }, 'week', '2026-12-26').map((r) => r.b)).toEqual([...Array<undefined>(6), 9] as number[]);
  expect(rowsOf({}, 'year', '2026-12-26')).toEqual([]);
});

test('a year that is not full says since when', () => {
  expect(saysOf(stars, 'year')).toBe('since Dec 6');
  // Only whole weeks are in the chart and in the sum of a year.
  const part = { ...stars, days: stars.days.slice(1) };
  expect([saysOf(part, 'year'), saysOf(part, 'year', false)]).toEqual(['since Dec 13', 'since Dec 7']);
  expect(saysOf(stars, 'week')).toBe('in 7 days');
});

test('every product has a line in the file of its kind, also without a kind, and nothing else gets in', () => {
  const nodes = { ...map.nodes, 'build-more': node('More tools'), 'tool-b--plain': node('plain'), 'build-devtools': node('Dev tools') };
  const links: [string, string][] = [['build-devtools', 'tool-acme--kit'], ['build-agents-mcp', 'tool-acme--kit'], ['build-more', 'tool-b--plain']];
  const full: MapFile = { ...map, nodes, links };
  const files = readLines({ day: '2026-12-26', products: { 'acme/kit': { s: 900, d: [1, 2], w: [] }, 'b/plain': { s: 5, d: [3], w: [] }, 'x/unknown': { s: 1, d: [], w: [] }, 'acme/kit2': { s: -1, d: 'x' } } }, full);
  expect(Object.fromEntries(Object.entries(files).map(([k, f]) => [k, Object.keys(f.products)]))).toEqual({ 'build-agents': ['tool-acme--kit'], 'build-more': ['tool-b--plain'] });
  expect(full.nodes['tool-acme--kit']?.g).toBe(900);
  const graph = graphOf(full), all = { ...stars, files: Object.keys(files) };
  expect([fileOf(graph, all, 'tool-acme--kit'), fileOf(graph, all, 'build-agents-mcp'), fileOf(graph, all, 'build-apps')]).toEqual(['build-agents', 'build-agents', undefined]);
  expect(trackFor(all, files, 'tool-acme--kit')?.d).toEqual([1, 2]);
  expect(trackFor(all, files, 'build-more')?.d).toEqual([3]);
  expect(trackFor(all, files, 'build')?.d.at(-1)).toBe(10);
  expect(trackFor(all, files, 'tool-nobody--knows')).toBeUndefined();
  for (const bad of [null, {}, { day: 'today', products: {} }, { day: '2026-12-26' }]) expect(readLines(bad, full)).toEqual({});
});

test('search finds a topic before a product, a product by its owner, and the larger one first', () => {
  const nodes = { ...map.nodes, 'tool-a--mcp-small': { ...node('mcp-small'), g: 5 }, 'tool-b--mcp-large': { ...node('mcp-large'), g: 5000 }, 'tool-deepseek-ai--v3': { ...node('V3'), g: 9 } };
  const graph = graphOf({ ...map, nodes });
  expect(seek(graph, 'MCP')).toEqual(['build-agents-mcp', 'tool-b--mcp-large', 'tool-a--mcp-small']);
  expect(seek(graph, 'deepseek v3')).toEqual(['tool-deepseek-ai--v3']);
  expect(seek(graph, '  ')).toEqual([]);
  expect(seek(graph, 'mcp', 1, (id) => id.startsWith('tool-'))).toEqual(['tool-b--mcp-large']);
});
