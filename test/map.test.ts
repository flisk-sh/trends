// The map and its numbers (scripts/map.ts, docs/adr/0001 and 0003).
import { expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import portal from '../portal.config.tsx';
import { check } from '../scripts/safety.ts';
import { buildMap, KEEP_DAYS, MIN_PEOPLE, readFeed, remember, weekOf, type Film, type Sources } from '../scripts/map.ts';
import { changes, graphOf, isThing, linesOf, madeAt, related, spread, stepTo, takeTurns, waysFrom } from '../src/way.ts';

const film = (over: Partial<Film>): Film => ({ id: '1', title: 'Fish and chips', channel: 'Someone', minutes: 9, labels: ['life/food'], words: 'food', address: 'https://videos.flisk.si/watch/vimeo/1', isPick: true, ...over });
const src: Sources = {
  gameKinds: { kinds: { puzzle: { label: 'Puzzle', kinds: { merge: 'Merge' } }, other: { label: 'Not a game', kinds: { page: 'Pages' } } }, about: { food: 'Food' }, play: { daily: 'A new one every day', adult: '18 and over' } },
  games: [
    { id: 'fruit', title: 'Fruit Merge', description: 'Drop fruit.', kind: 'puzzle/merge', about: ['food'], madeWith: 'Claude Opus 5.6' },
    { id: 'hex', title: 'Hex Merge', description: 'Drop tiles.', kind: 'puzzle/merge', play: ['daily'] },
    { id: 'door', title: 'Back Door', description: 'For adults.', kind: 'puzzle/merge', play: ['adult'] },
    { id: 'page', title: 'A page', description: 'Not a game.', kind: 'other/page' },
    { id: 'new', title: 'No kind', description: 'Not labelled.', kind: 'what/ever' },
  ],
  films: [film({}), film({ id: '2', title: 'A long night', words: 'health family' }), film({ id: '3', title: 'War diaries', words: 'history' }), film({ id: 'Ab-3', title: 'Bread', isPick: false })],
  filmLabel: (id) => ({ life: 'People', 'life/food': 'People: Food' })[id] ?? id,
  tools: [{ repo: 'acme/shop-kit', kind: 'apps/money' }, { repo: 'acme/unknown' }, { repo: 'site/acme.example', kind: 'apps/money' }, { repo: 'acme/free-porn', kind: 'apps/money' }],
  toolLabel: () => 'Apps: Money',
};
const now = new Date('2026-12-26T04:00:00Z');
const none = readFeed(null);
const feed = (items: object[], totals: object[] = []) => readFeed({ at: 'x', items, totals });
const play = (id: string, people: number) => ({ site: 'games.flisk.si', kind: 'play', id, people });
const watch = (id: string, people: number) => ({ site: 'videos.flisk.si', kind: 'watch', id, people });

test('five people is the least, and no one may lower it', () => expect(MIN_PEOPLE).toBeGreaterThanOrEqual(5));

test('the map is there without any people', () => {
  const { map, left } = buildMap(src, none, now);
  expect(map.nodes['play-puzzle-merge']).toEqual({ t: 'Merge', w: 'play', n: 2 });
  expect(map.nodes['about-food']).toEqual({ t: 'Food', w: 'both', n: 3 });
  expect(Object.values(map.nodes).some((n) => n.p !== undefined)).toBe(false);
  expect(left).toEqual({ 'games left out': 2, 'games without a kind': 1, 'films held back': 2, 'tools that are websites': 1, 'tools with a name that may not be shown': 1 });
});

test('what may not be shown is nowhere in the file', () => {
  const text = JSON.stringify(buildMap(src, feed([play('door', 50), watch('2', 50)]), now).map);
  for (const t of ['Back Door', 'A long night', 'War diaries', 'free-porn', 'game-door', 'film-2']) expect(text).not.toContain(t);
  expect(text).not.toContain('"p":');
});

test('a game has its people, and its labels add them up', () => {
  const { nodes } = buildMap(src, feed([play('fruit', 6), play('hex', 5)]), now).map;
  expect(nodes['game-fruit']?.p).toBe(6);
  expect(nodes['play-puzzle']?.p).toBe(11);
  expect(nodes['about-food']?.p).toBe(6);
});

test('a film never has a number next to its title, its subject does', () => {
  const { nodes } = buildMap(src, feed([watch('1', 9)]), now).map;
  expect(nodes['film-1']).toBeDefined();
  expect(nodes['film-1']?.p).toBeUndefined();
  expect(nodes['watch-life-food']?.p).toBe(9);
});

test('a number under five, another site, half a person or a thing we do not have changes nothing', () => {
  const bad = [play('fruit', 4), { ...play('fruit', 90), site: 'evil.example' }, play('fruit', 7.5), { ...play('fruit', 8), people: '8' }, play('nobody-knows', 80), null, 'x'];
  expect(buildMap(src, feed(bad as object[]), now).map.nodes).toEqual(buildMap(src, none, now).map.nodes);
  expect(readFeed({ items: 'x', totals: 7 })).toEqual({ at: undefined, items: [], totals: [], byHour: [], byDay: [] });
});

test('a whole site takes the number in which each person is counted once', () => {
  const { nodes } = buildMap(src, feed([play('fruit', 6), play('hex', 5)], [{ site: 'games.flisk.si', people: 7 }]), now).map;
  expect(nodes.play?.p).toBe(7);
});

test('the history has labels and never a single thing, and forgets after 90 days', () => {
  const week = weekOf(buildMap(src, feed([play('fruit', 6)]), now).map);
  expect(Object.keys(week.people).filter(isThing)).toEqual([]);
  expect(week.people['play-puzzle']).toBe(6);
  const old = [{ day: '2026-09-01', people: { play: 9 } }, { day: '2026-12-25', people: { play: 9, watch: 3 } }, { day: 'x', people: {} }, null, { day: '2026-12-26', people: { play: 99 } }];
  expect(KEEP_DAYS).toBe(90);
  expect(remember(old, week)).toEqual([{ day: '2026-12-25', people: { play: 9 } }, week]);
  expect(remember('x', week)).toEqual([week]);
});

const graph = graphOf(buildMap(src, none, now).map);

test('the way never ends: every point that is not waiting leads to another one', () => {
  for (const id of Object.keys(graph.nodes)) if (id !== 'home') expect([id, waysFrom(graph, id).length > 0]).toEqual([id, true]);
  expect(waysFrom(graph, 'game-fruit')).toEqual(['play-puzzle-merge', 'about-food', 'made-claude-opus-5-6', 'game-hex']);
  expect(waysFrom(graph, 'about-food')).toContain('watch-life-food');
});

test('a step back shortens the way', () => {
  expect(stepTo(['home', 'play'], 'play-puzzle')).toEqual(['home', 'play', 'play-puzzle']);
  expect(stepTo(['home', 'play', 'play-puzzle'], 'play')).toEqual(['home', 'play']);
});

test('nothing is lost when points take turns or spread out', () => {
  expect(takeTurns(['a1', 'a2', 'b1'], (s) => s.slice(0, 1))).toEqual(['a1', 'b1', 'a2']);
  expect(spread(['A', 'B', 'c', 'd', 'e'], (s) => s < 'a').sort()).toEqual(['A', 'B', 'c', 'd', 'e']);
  expect(spread([], () => true)).toEqual([]);
});

test('rising and falling needs a week, and says so until then', () => {
  expect(changes([])).toBeNull();
  expect(changes([{ day: '2026-12-25', people: { play: 9 } }, { day: '2026-12-26', people: { play: 12 } }])).toBeNull();
  expect(changes([{ day: '2026-12-18', people: { play: 9, watch: 6 } }, { day: '2026-12-26', people: { play: 12 } }])).toEqual({ since: '2026-12-18', up: [{ id: 'play', now: 12, before: 9 }], down: [{ id: 'watch', now: 0, before: 6 }] });
});

test('an hour or a day adds up for the labels, and the whole site has its own number', () => {
  const at = (id: string, when: string, people: number, site = 'games.flisk.si') => ({ site, id, at: when, people });
  const raw = { byHour: [at('fruit', '2026-12-26T03', 5), at('hex', '2026-12-26T03', 6), at('', '2026-12-26T03', 8), at('fruit', '2026-12-26T02', 4), at('fruit', 'yesterday', 9), at('fruit', '2026-12-26T01', 9, 'evil.example'), at('door', '2026-12-26T03', 9)], byDay: [at('1', '2026-12-25', 7, 'videos.flisk.si')] };
  const { series } = buildMap(src, readFeed(raw), now);
  expect(series.hour).toEqual([{ at: '2026-12-26T03', people: { play: 8, 'game-fruit': 5, 'game-hex': 6, 'play-puzzle': 11, 'play-puzzle-merge': 11, 'about-food': 5, 'made-claude-opus-5-6': 5, 'how-daily': 6 } }]);
  expect(series.day).toEqual([{ at: '2026-12-25', people: { 'watch-life': 7, 'watch-life-food': 7, 'about-food': 7 } }]);

  const hours = linesOf('hour', ['play', 'play-puzzle'], series, [], now.toISOString());
  expect(hours).toHaveLength(48);
  expect(hours.at(-2)).toEqual({ at: '12-26 03:00', play: 8, 'play-puzzle': 11 });
  expect(hours.at(-1)).toEqual({ at: '12-26 04:00' }); // too few people is a gap, not a zero
  const days = linesOf('day', ['about-food'], series, [], now.toISOString());
  expect(days).toHaveLength(30);
  expect(days.at(-2)).toEqual({ at: '12-25', 'about-food': 7 });
  expect(linesOf('week', ['play'], series, [{ day: '2026-12-26', people: { play: 9, watch: 7 } }], now.toISOString())).toEqual([{ at: '12-26', play: 9 }]);
});

test('close to a topic are other topics and never a single thing', () => {
  const { top } = related(graph, 'about-food', []);
  expect(top).toContain('play-puzzle-merge');
  expect(top).toContain('watch-life-food');
  expect(top.filter((id) => isThing(id) || id === 'home' || id === 'about-food')).toEqual([]);
});

test('the ids that Flisk Ads reads keep their shape', () => {
  const people = [play('fruit', 6), play('hex', 6), watch('1', 6)];
  const ids = Object.keys(weekOf(buildMap(src, feed(people), now).map).people).sort();
  expect(ids).toEqual(['about-food', 'how-daily', 'made-claude-opus-5-6', 'play', 'play-puzzle', 'play-puzzle-merge', 'watch', 'watch-life', 'watch-life-food']);
});

test('the page says until when it counted, in UTC', () => expect(madeAt('2026-12-26T17:05:09Z')).toBe('26 December, 17:05 UTC'));

test('the sitemap has every page that robots may read, and no point of the map', () => {
  const listed = [...readFileSync('public/sitemap.xml', 'utf8').matchAll(/<loc>https:\/\/trends\.flisk\.si([^<]*)<\/loc>/g)].map((m) => m[1]).sort();
  expect(listed).toEqual(portal.screens.filter((s) => !s.path.includes(':')).map((s) => s.path).sort());
  expect(readFileSync('public/robots.txt', 'utf8')).toContain('Disallow: /on/');
});

test('a page view costs no Worker request: nobody signs in, and only the health check and a broken page\'s report run the Worker', () => {
  expect(portal.hasNoSignIn).toBe(true);
  expect(readFileSync('wrangler.toml', 'utf8')).toContain('run_worker_first = ["/healthz", "/api/trace"]');
  expect(readFileSync('PRIVACY.md', 'utf8')).not.toContain('__Host-');
});

test('the whole way: what Analytics gives after five people came is on the map', () => {
  // The same file is the expected answer of a test in flisk-sh/analytics, which sends the messages of five people through its Worker.
  const list = JSON.parse(readFileSync('test/feed.json', 'utf8')) as object;
  const { map, series } = buildMap({ ...src, games: [{ id: 'koi-pond', title: 'Koi Pond', description: 'Fish.', kind: 'puzzle/merge' }] }, readFeed(list), now);
  expect(['game-koi-pond', 'play', 'search-space', 'go-museum', 'read-animals'].map((id) => map.nodes[id]?.p)).toEqual([5, 5, 5, 5, 5]);
  expect(series.day[0]?.people).toMatchObject({ 'search-space': 5, 'go-museum': 5, 'read-animals': 5, 'game-koi-pond': 5 });
  // No number for a whole site of topics, none added to a subject, and none in the days that count a week.
  expect([map.nodes.search?.p, map.nodes.go?.p, map.nodes.read?.p, map.nodes['about-space']?.p]).toEqual([undefined, undefined, undefined, undefined]);
  expect(Object.keys(weekOf(map).people).filter((id) => /^(search|go|read)/.test(id))).toEqual([]);
});

test('a topic that is not in our list, or that four people met, does not get in', () => {
  const bad = feed([{ site: 'search.flisk.si', id: 'jane doe', people: 50 }, { site: 'search.flisk.si', id: 'constructor', people: 50 }, { site: 'search.flisk.si', id: 'museum', people: 50 }, { site: 'maps.flisk.si', id: 'hospital', people: 50 }, { site: 'library.flisk.si', id: 'music', people: 4 }], [{ site: 'search.flisk.si', people: 90 }]);
  expect(bad.items).toEqual([]);
  const { map } = buildMap(src, bad, now);
  expect(Object.values(map.nodes).filter((n) => n.w === 'topic' && n.p)).toEqual([]);
  expect(JSON.stringify(map)).not.toMatch(/jane|hospital/);
});

test('every topic has a safe name and a way on, and stands next to its subject', () => {
  const { map } = buildMap(src, none, now), graph = graphOf(map);
  const topics = Object.entries(map.nodes).filter(([, n]) => n.w === 'topic');
  expect(topics).toHaveLength(3 + 23 + 23 + 28);
  for (const [, n] of topics) expect(check(n.t).ok).toBe(true);
  expect(graph.near.get('about-food')).toContain('search-food');
  expect(graph.near.get('about-food')).toContain('go-cafe');
});
