#!/usr/bin/env bun
// Reads our catalogues and the public list of Analytics, and writes public/data/. It runs before the build of a deploy (docs/adr/0002).
// A catalogue that does not answer stops the deploy, so the live site keeps what it has. Without the list of people the map keeps
// the numbers it had, and the page says from when they are.
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compareShelf, learnShelf, onlyNames, ownShelf, readLaunches, toolId, toolShelves, votoShelf, websiteShelf, type App, type Listed, type Lesson, type Server, type Listing, type Site, type Tab } from './shelves.ts';
import { tables } from '../src/rise.ts';
import { allowed, readRules } from './gate.ts';
import { readLines, readStars } from './stars.ts';
import { buildMap, readFeed, remember, weekOf, type Film, type Game, type GameKinds, type Tool } from './map.ts';

const RAW = 'https://raw.githubusercontent.com/flisk-sh';
// Another branch of a repository, to try labels before they are merged: GAMES_REF, VIDEOS_REF, RANKER_REF.
const from = (repo: string) => `${RAW}/${repo}/${process.env[`${repo.toUpperCase().replaceAll('-', '_')}_REF`] ?? 'main'}`;
const LIVE = process.env.TRENDS_LIVE ?? 'https://trends.flisk.si';

async function get(url: string): Promise<Response> {
  const res = await fetch(url, { signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'flisk-trends/1.0 (https://trends.flisk.si)' } });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res;
}
const yaml = async <T>(url: string) => Bun.YAML.parse(await (await get(url)).text()) as T;
const json = async <T>(url: string) => (await get(url)).json() as Promise<T>;
const maybe = async (url: string): Promise<unknown> => json<unknown>(url).catch((e: Error) => { console.warn(`Not read: ${String(e.message).replace(/[\r\n]+/g, ' ')}`); return null; });

/** Modules of another repository of ours. */
async function modules<T>(repo: string, files: [string, ...string[]]): Promise<T> {
  const dir = mkdtempSync(join(tmpdir(), 'trends-'));
  try {
    writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
    await Promise.all(files.map(async (f) => writeFileSync(join(dir, f.split('/').at(-1) ?? f), await (await get(`${from(repo)}/src/${f}`)).text())));
    return await import(join(dir, files[0].split('/').at(-1) ?? '')) as T;
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

interface Pick { id: string; src: string; title: string; channel: string; duration: number; topics: string; published?: string }
interface Collected extends Pick { host: string; text?: string }
interface Subjects { subjectsOf(v: { title: string; text?: string; topics: string; own?: boolean }): string[]; subjectLabel(id: string): string }

/** Our MCP servers that are not in the catalogue of Flisk Tools. */
const SERVERS = ['eol-check', 'link-preview', 'mail-score', 'pin-check', 'real-package'];

/** The public board of Voto for the last days: what launched, never how it does. A day without a board answers 404. */
const today = new Date().toISOString().slice(0, 10);
const boardOf = async (day: string) => ({ day, board: await maybe(`https://voto.flisk.si/api/v1/days/${day}/board`) });
const lastDays = (n: number) => Array.from({ length: n }, (_, i) => new Date(Date.parse(today) - i * 864e5).toISOString().slice(0, 10));

const [launchesBefore, boards, voto, servers, apps, lines, linesBefore, games, gameKinds, picks, subjects, collected, tools, kinds, listings, tabs, names, lessons, ai, sites, rising, risingBefore, feed, before, history] = await Promise.all([
  maybe(`${LIVE}/data/launches.json`),
  Promise.all(lastDays(7).map(boardOf)),
  modules<{ CATALOG: Listed[] }>('voto', ['data/catalog.ts']),
  Promise.all(SERVERS.map((s) => json<Server>(`${RAW}/${s}/main/server.json`))),
  json<App[]>(`${from('flisk-tools')}/catalog/flisk.json`),
  maybe(process.env.TRENDS_LINES ?? 'https://ranker.flisk.si/api/v1/trends/products'),
  maybe(`${LIVE}/data/lines-raw.json`),
  json<Game[]>(`${from('games')}/public/catalog.json`),
  json<GameKinds>(`${from('games')}/public/kinds.json`),
  modules<{ PICKS: Pick[] }>('videos', ['picks.js']),
  modules<Subjects>('videos', ['subjects.js']),
  json<{ videos: Collected[] }>(`${RAW}/videos/catalogue/catalogue.json`),
  json<Tool[]>('https://ranker.flisk.si/api/repos'),
  modules<{ kindLabel(id: string): string }>('ranker', ['kinds.js', 'score.js']),
  json<Listing[]>(`${from('flisk-tools')}/catalog/roadmap.json`),
  yaml<Tab[]>(`${from('command-comparer')}/_data/tabs.yml`),
  yaml<Record<string, { name: string }>>(`${from('command-comparer')}/_data/tools.yml`),
  yaml<{ courses: Lesson[]; paths: Lesson[] }>(`${from('learn')}/content/courses.yaml`),
  yaml<(Lesson & { course?: string })[]>(`${from('learn')}/content/parts.yaml`),
  json<Site[]>(`${from('websites')}/data/sites.json`),
  maybe(process.env.TRENDS_STARS ?? 'https://ranker.flisk.si/api/v1/trends'),
  maybe(`${LIVE}/data/stars-raw.json`),
  maybe(process.env.TRENDS_FEED ?? 'https://analytics.flisk.si/api/trends'),
  maybe(`${LIVE}/data/people.json`),
  maybe(`${LIVE}/data/history.json`),
]);

// Ranker leaves out what is blocked by itself. These lists are read from the files, where a blocked one still is.
const rules = await readRules();

const film = (v: Pick, address: string, isPick: boolean, text?: string): Film => ({
  id: v.id, title: v.title, channel: v.channel, minutes: Math.max(1, Math.round(v.duration / 60)), address, isPick, words: v.topics, day: v.published,
  labels: subjects.subjectsOf({ title: v.title, text, topics: v.topics, own: isPick }),
});
const films = [
  ...picks.PICKS.map((p) => film(p, `https://videos.flisk.si/watch/${p.src}/${p.id}`, true)),
  ...collected.videos.map((v) => film(v, `https://videos.flisk.si/watch/${v.src}/${v.src === 'peertube' ? `${v.host}/` : ''}${v.id}`, false, v.text)),
];

const launches = readLaunches(launchesBefore, boards, today);
const own = ownShelf(apps, servers);
const known = onlyNames([...own.items.map((i): [string, string] => [i.title, i.id]), ...tools.filter((t) => !t.repo.startsWith('site/')).map((t): [string, string] => [t.repo.split('/')[1] ?? '', toolId(t.repo)])]);
const people = readFeed(feed ?? before);
const { map, series, left } = buildMap({ games: allowed(games, rules), gameKinds, films, filmLabel: subjects.subjectLabel, tools, toolLabel: kinds.kindLabel, shelves: [own, votoShelf(launches, allowed(voto.CATALOG, rules), known), ...toolShelves(allowed(listings, rules)), compareShelf(tabs, names, listings), websiteShelf(allowed(sites, rules)), learnShelf(lessons.courses, ai.filter((p) => p.course === 'ai'), lessons.paths)] }, people, new Date());
mkdirSync('public/data', { recursive: true });
const write = (name: string, data: unknown) => writeFileSync(`public/data/${name}.json`, JSON.stringify(data));
write('people', people);
write('launches', launches);
write('series', series);
// Without an answer from Ranker the stars of the time before stay, and their days say from when they are.
write('stars-raw', rising ?? risingBefore);
write('lines-raw', lines ?? linesBefore);
// One file for each wide kind, so a page reads only the products next to it. It also puts the stars on the map.
const files = readLines(lines ?? linesBefore, map);
for (const [id, file] of Object.entries(files)) write(`lines-${id}`, file);
write('map', map);
const stars = { ...readStars(rising ?? risingBefore, map), files: Object.keys(files) };
write('stars', stars);
for (const [name, text] of Object.entries(tables(stars, (id) => map.nodes[id]?.t ?? id))) writeFileSync(`public/data/${name}`, text);
write('history', remember(history, weekOf(map)));
console.log(`${Object.keys(map.nodes).length} points, ${map.links.length} links, ${people.items.length} things with enough people, ${stars.products.length} rising products${feed ? '' : ' (from before)'}. Left out: ${JSON.stringify(left)}`);
