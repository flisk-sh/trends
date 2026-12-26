// The sites that go on the map as shelves, and whose numbers may show where (docs/adr/0004).
import { expect, test } from 'bun:test';
import { codeOf } from '../scripts/code.ts';
import { buildMap, readFeed, weekOf, type Sources } from '../scripts/map.ts';
import { compareShelf, learnShelf, onlyNames, ownShelf, readLaunches, toolShelves, votoShelf, websiteShelf, type Listing } from '../scripts/shelves.ts';
import { graphOf, waysFrom } from '../src/way.ts';

const listings: Listing[] = [
  { kind: 'tool', id: 'tilt', name: 'Tilt', tagline: 'Live updates', category: 'Kubernetes dev', repo: 'tilt-dev/tilt' },
  { kind: 'tool', id: 'compose', name: 'Compose', category: 'Compose', repo: 'docker/compose' },
  { kind: 'tool', id: 'no-repo', name: 'Closed Tool', category: 'Compose' },
  { kind: 'skill', id: 'write-tests', name: 'write-tests', category: 'Test', repo: 'jane-doe/skills' },
];
const src: Sources = {
  games: [], gameKinds: { kinds: {}, about: {}, play: {} }, films: [], filmLabel: (id) => id,
  tools: [{ repo: 'tilt-dev/Tilt', kind: 'code/servers' }], toolLabel: () => 'Tools for programmers: Servers and clouds',
  shelves: [
    ...toolShelves(listings),
    compareShelf([{ id: 'overview', name: 'Overview', tools: [] }, { id: 'compose-tilt', name: 'Compose & Tilt', tools: ['compose', 'tilt', 'gone'] }], { compose: { name: 'Docker Compose' }, tilt: { name: 'Tilt' }, gone: { name: 'Gone' } }, listings),
    websiteShelf([{ id: 'aquarium', title: 'An aquarium', url: 'https://fish.example/', kind: '3d' }, { id: 'g', title: 'A game', url: 'https://g.example/', kind: 'games' }, { id: 'x', title: 'Bad', url: 'javascript:alert(1)', kind: 'ui' }]),
    learnShelf([{ id: 'docker', title: 'Docker' }], [{ id: 'models', title: 'Talk to a model' }], [{ id: 'owner', title: 'More customers' }]),
  ],
};
const now = new Date('2026-12-26T04:00:00Z');
const seen = (site: string, key: string, people: number) => ({ site, id: codeOf(site, key), people });
const build = (items: object[] = [], totals: object[] = [], more: object = {}) => buildMap(src, readFeed({ items, totals, ...more }), now);

test('the code is the one that Analytics makes', () => expect(codeOf('ranker.flisk.si', 'Acme/Shop-Kit')).toBe('bbd789bb9248b0dc'));

test('a product that two sites list is one point with both labels', () => {
  const { nodes, links } = build().map;
  expect(nodes['tool-tilt-dev--tilt']).toEqual({ t: 'Tilt', w: 'build', a: 'https://tools.flisk.si/listing/tilt', d: 'Live updates' });
  const near = links.filter((l) => l.includes('tool-tilt-dev--tilt')).flat().filter((id) => id !== 'tool-tilt-dev--tilt').sort();
  expect(near).toEqual(['build-code-servers', 'build-devtools-kubernetes-dev', 'versus-compose-tilt']);
  expect(nodes.build?.n).toBe(6); // 3 tools, 1 skill, 1 comparison, 1 website: Tilt once
});

test('what is not for the map is not on it', () => {
  const { nodes } = build().map;
  for (const id of ['versus-overview', 'site-g', 'site-x']) expect(nodes[id]).toBeUndefined();
  expect(nodes['site-aquarium']).toBeDefined();
  expect(nodes['about-3d']).toBeDefined();
});

test('somebody else\'s product never has a number, its kind and category do', () => {
  const { nodes } = build([seen('ranker.flisk.si', 'tilt-dev/tilt', 41), seen('tools.flisk.si', 'tilt', 6), seen('tools.flisk.si', 'write-tests', 7)]).map;
  expect(nodes['tool-tilt-dev--tilt']?.p).toBeUndefined();
  expect(nodes['skill-write-tests']?.p).toBeUndefined();
  expect(nodes['build-code-servers']?.p).toBe(41);
  expect(nodes['build-devtools-kubernetes-dev']?.p).toBe(6);
  expect(nodes['build-skills-test']?.p).toBe(7);
});

test('our own comparison and course have one', () => {
  const { nodes } = build([seen('cmd.flisk.si', 'compose-tilt', 5), seen('learn.flisk.si', 'courses/docker', 8)]).map;
  expect(nodes['versus-compose-tilt']?.p).toBe(5);
  expect(nodes['course-docker']?.p).toBe(8);
  expect(nodes['learn-courses']?.p).toBe(8);
});

test('three sites make one number for Build, and one line in the chart', () => {
  const at = '2026-12-26T03';
  const { map, series } = build([], [{ site: 'ranker.flisk.si', people: 30 }, { site: 'tools.flisk.si', people: 9 }, { site: 'learn.flisk.si', people: 6 }], { byHour: [{ site: 'ranker.flisk.si', id: '', at, people: 9 }, { site: 'cmd.flisk.si', id: '', at, people: 5 }, { ...seen('ranker.flisk.si', 'tilt-dev/tilt', 7), at }] });
  expect(map.nodes.build?.p).toBe(39);
  expect(map.nodes.learn?.p).toBe(6);
  expect(series.hour).toEqual([{ at, people: { build: 14, 'build-code': 7, 'build-code-servers': 7, 'about-computers': 7 } }]);
});

test('Voto, a name in place of a code, and a thing we do not have change nothing', () => {
  expect(build([{ site: 'voto.flisk.si', id: 'x', people: 90 }, { site: 'ranker.flisk.si', id: 'tilt-dev/tilt', people: 90 }, seen('ranker.flisk.si', 'jane-doe/private', 90)], [{ site: 'voto.flisk.si', people: 90 }]).map).toEqual(build().map);
});

test('the history has no single thing, and every new point leads on', () => {
  const { map } = build([seen('cmd.flisk.si', 'compose-tilt', 5), seen('learn.flisk.si', 'courses/docker', 8)]);
  expect(Object.keys(weekOf(map).people).sort()).toEqual(['build', 'build-compare', 'learn', 'learn-courses']);
  const graph = graphOf(map);
  // This example has no games and no films, so Play and Watch lead nowhere here.
  for (const [id, n] of Object.entries(graph.nodes)) if (n.w !== 'wait' && !['home', 'play', 'watch'].includes(id)) expect([id, waysFrom(graph, id).length > 0]).toEqual([id, true]);
});

test('our own MCP servers are in our shelf and with all MCP servers, and a tool without a kind is still there', () => {
  const own = ownShelf([{ kind: 'app', id: 'citable', name: 'Citable', repo: 'flisk-sh/citable', url: 'https://citable.flisk.si', mcp: {} }, { kind: 'app', id: 'md2html', name: 'md2html', url: 'https://github.com/flisk-sh/md2html', mcp: null }, { kind: 'skill', id: 's', name: 's', url: 'https://x.example' }], [{ name: 'si.flisk/link-preview', title: 'Link Preview Check', description: 'Why a link looks broken.', websiteUrl: 'https://link-preview.flisk.si/' }]);
  const { map } = buildMap({ ...src, tools: [{ repo: 'a/server', kind: 'agents/mcp' }, { repo: 'b/plain' }], toolLabel: () => 'AI agents: MCP servers', shelves: [own] }, readFeed(null), new Date('2026-12-26T00:00:00Z'));
  const graph = graphOf(map);
  expect(graph.near.get('build-agents-mcp')?.sort()).toEqual(['build-agents', 'tool-a--server', 'tool-flisk-sh--citable', 'tool-flisk-sh--link-preview']);
  expect(map.nodes['build-agents-mcp']?.n).toBe(3);
  expect(graph.near.get('build-flisk')?.sort()).toEqual(['build', 'tool-flisk-sh--citable', 'tool-flisk-sh--link-preview', 'tool-flisk-sh--md2html']);
  expect(graph.near.get('build-more')).toEqual(['build', 'tool-b--plain']);
});

test('Voto gives names and days, and never a vote, a place or a score', () => {
  const id = '01a2b397-9074-700a-bd88-179a412e22ba', other = id.replace('01', '02');
  const board = { sealed: true, launches: [{ listing_id: id, name: 'Kite', tagline: 'Flies', rank: 1, score: 99, votes: 12 }, { listing_id: 'nope', name: 'Bad' }, null] };
  const old = [{ listing_id: other, name: 'Older', day: '2026-12-01' }, { listing_id: other, name: 'Pulled', day: '2026-12-26' }, { listing_id: other, name: 'Long ago', day: '2026-01-01' }];
  const launches = readLaunches(old, [{ day: '2026-12-26', board }, { day: '2026-12-25', board: null }], '2026-12-26');
  expect(launches).toEqual([{ listing_id: id, name: 'Kite', tagline: 'Flies', day: '2026-12-26' }, { listing_id: other, name: 'Older', day: '2026-12-01' }]);
  expect(readLaunches({ x: 1 }, [], '2026-12-26')).toEqual([]);
  const known = onlyNames([['sync-thing', 'tool-a--syncthing'], ['twin', 'tool-a--twin'], ['Twin', 'tool-b--twin']]);
  const shelf = votoShelf(launches, [{ name: 'Syncthing', website_url: 'https://syncthing.net' }, { name: 'Twin', website_url: 'https://twin.example' }, { name: 'Kite', website_url: 'https://kite.example' }, { name: 'Bad', website_url: 'javascript:alert(1)' }], known);
  expect(shelf.items.map((i) => [i.id, i.part])).toEqual([['voto-kite', 'Launched'], ['voto-older', 'Launched'], ['tool-a--syncthing', 'Listed'], ['voto-twin', 'Listed']]);
  const { map } = buildMap({ ...src, tools: [], shelves: [shelf] }, readFeed({ items: [{ site: 'voto.flisk.si', id: 'x', people: 50 }] }), new Date('2026-12-26T00:00:00Z'));
  expect(map.nodes['voto-kite']).toEqual({ t: 'Kite', w: 'build', a: `https://voto.flisk.si/listings/${id}`, d: 'Flies', s: '2026-12-26' });
  expect(JSON.stringify(map)).not.toMatch(/"rank"|score|votes|"p":/);
});
