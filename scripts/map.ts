// From our catalogues and the public list of Analytics to the files that the page reads. Pure: no network, and the clock is given.
import { codeOf } from './code.ts';
import { check, mayShowRepo } from './safety.ts';
import { slug, toolId, type Shelf } from './shelves.ts';
import { FILM, HOLD_BACK, SUBJECTS, TOOL } from './subjects.ts';

/** Never below 5 (docs/adr/0001); a test holds it. */
export const MIN_PEOPLE = 5;
export const KEEP_DAYS = 90;

export type World = 'home' | 'play' | 'watch' | 'build' | 'learn' | 'both' | 'wait';
/** t: label, w: world, a: address of the thing itself, d: a sentence about it, n: things behind it, p: people in 7 days (from 5 on), s: the day it came, g: its GitHub stars */
export interface Node { t: string; w: World; a?: string; d?: string; n?: number; p?: number; s?: string; g?: number }
export interface MapFile { made: string; nodes: Record<string, Node>; links: [string, string][] }

export interface Kinds { label: string; kinds: Record<string, string> }
export interface GameKinds { kinds: Record<string, Kinds>; about: Record<string, string>; play: Record<string, string> }
export interface Game { id: string; title: string; description: string; kind: string; about?: string[]; play?: string[]; madeWith?: string; added?: string }
/** `labels` are ids such as "space/moon". `isPick`: chosen by us, so Analytics may count it. */
export interface Film { id: string; title: string; channel: string; minutes: number; labels: string[]; words: string; address: string; isPick: boolean; day?: string }
export interface Tool { repo: string; kind?: string }
export interface Sources { games: Game[]; gameKinds: GameKinds; films: Film[]; filmLabel: (id: string) => string; tools: Tool[]; toolLabel: (id: string) => string; shelves?: Shelf[] }

/** `at` is an hour (2026-12-26T14, UTC) or a day. An `id` of '' is the whole site. */
export interface Time { site: string; id: string; at: string; people: number }
export interface Feed { at?: string; items: { site: string; id: string; people: number }[]; totals: { site: string; people: number }[]; byHour: Time[]; byDay: Time[] }
/** For each hour or day, the people of each point of the map that had enough. */
export interface Series { hour: { at: string; people: Record<string, number> }[]; day: { at: string; people: Record<string, number> }[] }
export interface Week { day: string; people: Record<string, number> }

const GAMES = 'games.flisk.si', VIDEOS = 'videos.flisk.si', RANKER = 'ranker.flisk.si';
/** The sites that Analytics counts, and the point of the map for the whole site. */
const WHOLE: Record<string, string> = { [GAMES]: 'play', [VIDEOS]: 'watch', [RANKER]: 'build', 'tools.flisk.si': 'build', 'cmd.flisk.si': 'build', 'learn.flisk.si': 'learn' };
/** The products without a kind. */
export const MORE = 'build-more';
const WORLDS = new Set(Object.values(WHOLE));

/** Only numbers from 5 on and only our own sites, even if the other side let more through. */
export function readFeed(raw: unknown): Feed {
  const list = (x: unknown) => (Array.isArray(x) ? x : []).filter((i): i is { site: string; id: string; people: number } => Boolean(i) && Object.hasOwn(WHOLE, i.site) && Number.isInteger(i.people) && i.people >= MIN_PEOPLE);
  const r = (raw ?? {}) as { at?: unknown; items?: unknown; totals?: unknown; byHour?: unknown; byDay?: unknown };
  const times = (x: unknown, shape: RegExp) => list(x).flatMap((i) => { const { at } = i as Partial<Time>; return typeof i.id === 'string' && typeof at === 'string' && shape.test(at) ? [{ site: i.site, id: i.id, at, people: i.people }] : []; });
  return {
    at: typeof r.at === 'string' ? r.at : undefined,
    items: list(r.items).filter((i) => typeof i.id === 'string').map(({ site, id, people }) => ({ site, id, people })),
    totals: list(r.totals).map(({ site, people }) => ({ site, people })),
    byHour: times(r.byHour, /^\d{4}-\d\d-\d\dT\d\d$/),
    byDay: times(r.byDay, /^\d{4}-\d\d-\d\d$/),
  };
}

const dayOf = (day?: string) => (day && /^\d{4}-\d\d-\d\d/.test(day) ? { s: day.slice(0, 10) } : {});

export function buildMap(src: Sources, feed: Feed, now: Date): { map: MapFile; series: Series; left: Record<string, number> } {
  const nodes: Record<string, Node> = {}, links = new Map<string, [string, string]>(), left: Record<string, number> = {};
  const things = new Map<string, Set<string>>(), people = new Map<string, number>();
  const add = (id: string, node: Node) => { nodes[id] ??= node; return id; };
  const link = (a: string, b: string) => { if (!links.has(`${b} ${a}`)) links.set(`${a} ${b}`, [a, b]); };
  const leave = (why: string) => { left[why] = (left[why] ?? 0) + 1; };
  const subject = (key: string) => { const t = SUBJECTS[key]; return t ? add(`about-${key}`, { t, w: 'both' }) : null; };
  const seen = new Map(feed.items.map((i) => [`${i.site} ${i.id}`, i.people]));

  add('home', { t: 'Flisk', w: 'home' });
  add('build', { t: 'Build', w: 'build', a: 'https://ranker.flisk.si/' });
  add('read', { t: 'Read', w: 'wait', a: 'https://library.flisk.si/', d: 'Library is not counted yet. An article will take its subject from Wikipedia.' });
  add('watch', { t: 'Watch', w: 'watch', a: 'https://videos.flisk.si/' });
  add('go', { t: 'Go', w: 'wait', a: 'https://maps.flisk.si/', d: 'Maps is not counted yet. A place will be a city and a kind of place, never an address.' });
  add('play', { t: 'Play', w: 'play', a: 'https://games.flisk.si/' });
  add('search', { t: 'Search', w: 'wait', a: 'https://search.flisk.si/', d: 'Search is not counted yet. We do not keep what people type. A search will count only when it matches something on this map.' });
  for (const id of ['build', 'read', 'watch', 'go', 'play', 'search']) link('home', id);
  if (src.shelves?.some((s) => s.world === 'learn')) { add('learn', { t: 'Learn', w: 'learn', a: 'https://learn.flisk.si/' }); link('home', 'learn'); }

  /** Every label of a thing gets the thing, and its people when there are enough. */
  // The whole site has a line of its own, in which each person is counted once, so its things do not add to it.
  const pointsOf = new Map<string, string[]>(Object.entries(WHOLE).map(([site, world]) => [`${site} `, [world]]));
  const follow = (key: string, points: string[]) => pointsOf.set(key, [...new Set([...(pointsOf.get(key) ?? []), ...points])].filter((l) => !WORLDS.has(l)));
  const put = (thing: string, labels: string[], n?: number) => {
    for (const l of new Set(labels)) {
      things.set(l, (things.get(l) ?? new Set()).add(thing));
      if (n) people.set(l, (people.get(l) ?? 0) + n);
    }
  };

  for (const g of src.games) {
    const [top = '', part = ''] = String(g.kind).split('/');
    const kind = src.gameKinds.kinds[top], name = kind?.kinds[part];
    if (!kind || !name) { leave('games without a kind'); continue; }
    if (g.play?.includes('adult') || (top === 'other' && part === 'page')) { leave('games left out'); continue; }
    if (!check(g.title).ok) { leave('games with a title that may not be shown'); continue; }
    const n = seen.get(`${GAMES} ${g.id}`);
    const id = add(`game-${g.id}`, { t: g.title, w: 'play', a: `https://games.flisk.si/play/${g.id}`, d: g.description, ...dayOf(g.added), ...(n && { p: n }) });
    const a = add(`play-${top}`, { t: kind.label, w: 'play' }), b = add(`play-${top}-${part}`, { t: name, w: 'play' });
    link('play', a); link(a, b); link(b, id);
    const labels = ['play', a, b];
    for (const s of g.about ?? []) { const x = subject(s); if (x) { link(x, id); labels.push(x); } }
    for (const p of g.play ?? []) { const t = src.gameKinds.play[p]; if (t) { const x = add(`how-${p}`, { t, w: 'play' }); link(x, id); labels.push(x); } }
    if (g.madeWith) { const x = add(`made-${slug(g.madeWith)}`, { t: `Made with ${g.madeWith}`, w: 'play' }); link(x, id); labels.push(x); }
    put(id, labels, n);
    follow(`${GAMES} ${g.id}`, [id, ...labels]);
  }

  for (const f of src.films) {
    if (HOLD_BACK.test(`${f.words} ${f.title}`)) { leave('films held back'); continue; }
    if (!f.labels.length) { leave('films without a subject'); continue; }
    if (!check(f.title.slice(0, 80)).ok) { leave('films with a title that may not be shown'); continue; }
    // No number of people next to a film, ever (docs/adr/0001).
    const id = add(`film-${slug(f.id)}`, { t: f.title.slice(0, 120), w: 'watch', a: f.address, d: `From ${f.channel}, ${f.minutes} ${f.minutes === 1 ? 'minute' : 'minutes'}.`, ...dayOf(f.day) });
    const labels = ['watch'];
    for (const l of f.labels) {
      const [top = '', part] = l.split('/');
      const a = add(`watch-${top}`, { t: src.filmLabel(top), w: 'watch' });
      link('watch', a); labels.push(a);
      let at = a;
      if (part) { at = add(`watch-${top}-${part}`, { t: src.filmLabel(l).split(': ').at(-1) ?? l, w: 'watch' }); link(a, at); labels.push(at); }
      link(at, id);
      const x = subject(FILM[l] ?? FILM[top] ?? '');
      if (x) { link(x, at); labels.push(x); }
    }
    put(id, labels, f.isPick ? seen.get(`${VIDEOS} ${f.id}`) : undefined);
    if (f.isPick) follow(`${VIDEOS} ${f.id}`, labels);
  }

  for (const shelf of src.shelves ?? []) {
    const [top, name] = shelf.top;
    for (const i of shelf.items) {
      if (!check(i.title.slice(0, 80).replace(/[-_]+/g, ' ')).ok || HOLD_BACK.test(i.title)) { leave(`${shelf.site}: titles that may not be shown`); continue; }
      const key = i.key && codeOf(shelf.site, i.key), n = key ? seen.get(`${shelf.site} ${key}`) : undefined;
      add(i.id, { t: i.title.slice(0, 120), w: shelf.world, a: i.address, d: i.about, ...dayOf(i.day), ...(n && shelf.isOurs && { p: n }) });
      add(top, { t: name, w: shelf.world });
      if (top !== shelf.world) link(shelf.world, top);
      const part = i.part ? add(`${top}-${slug(i.part)}`, { t: i.part, w: shelf.world }) : top;
      if (part !== top) link(top, part);
      link(part, i.id);
      const labels = [shelf.world, top, part], x = subject(i.subject ?? '');
      if (x) { link(x, i.id); labels.push(x); }
      for (const o of i.near ?? []) if (nodes[o]) link(i.id, o);
      put(i.id, labels, n);
      if (key) follow(`${shelf.site} ${key}`, shelf.isOurs ? [i.id, ...labels] : labels);
    }
  }

  for (const t of src.tools) {
    const [owner, name] = t.repo.split('/');
    if (!owner || !name || owner === 'site') { leave('tools that are websites'); continue; }
    if (!mayShowRepo(t.repo)) { leave('tools with a name that may not be shown'); continue; }
    const id = add(toolId(t.repo), { t: name, w: 'build', a: `https://ranker.flisk.si/${t.repo}`, d: `By ${owner}, on GitHub.` });
    // A product that does not say what it is stays findable, with the others like it (docs/adr/0006).
    const [wide, narrow] = t.kind ? src.toolLabel(t.kind).split(': ') : [], isKnown = Boolean(t.kind && wide && narrow);
    const a = isKnown ? add(`build-${t.kind?.split('/')[0]}`, { t: wide ?? '', w: 'build' }) : add(MORE, { t: 'More tools', w: 'build', d: 'Products that do not say what kind they are.' });
    const b = isKnown ? add(`build-${t.kind?.replace('/', '-')}`, { t: narrow ?? '', w: 'build' }) : a;
    link('build', a); if (a !== b) link(a, b); link(b, id);
    const x = isKnown ? subject(TOOL[t.kind ?? ''] ?? '') : null;
    if (x) link(x, b);
    // A product can belong to one person, so its number goes to its kind and never next to its name (docs/adr/0004).
    const labels = ['build', a, b, ...(x ? [x] : [])], key = `${RANKER} ${codeOf(RANKER, t.repo)}`;
    put(id, labels, seen.get(key));
    follow(key, labels);
  }

  for (const i of (src.shelves ?? []).flatMap((s) => s.items)) if (i.also && nodes[i.id] && nodes[i.also]) { link(i.also, i.id); put(i.id, [i.also]); }

  for (const [id, set] of things) { const n = nodes[id]; if (n) n.n = set.size; }
  for (const [id, n] of people) { const node = nodes[id]; if (node && n >= MIN_PEOPLE) node.p = n; }
  // For a whole site Analytics counted each person once, which is better than adding up.
  const whole = new Map<string, number>();
  for (const t of feed.totals) { const w = WHOLE[t.site]; if (w) whole.set(w, (whole.get(w) ?? 0) + t.people); }
  for (const [w, n] of whole) { const node = nodes[w]; if (node) node.p = n; }
  const seriesOf = (times: Time[]) => {
    const by = new Map<string, Record<string, number>>();
    for (const t of times) for (const point of pointsOf.get(`${t.site} ${t.id}`) ?? []) {
      const people = by.get(t.at) ?? {};
      people[point] = (people[point] ?? 0) + t.people;
      by.set(t.at, people);
    }
    return [...by].map(([at, p]) => ({ at, people: p })).sort((a, b) => (a.at < b.at ? -1 : 1));
  };
  return { series: { hour: seriesOf(feed.byHour), day: seriesOf(feed.byDay) }, map: { made: now.toISOString(), nodes, links: [...links.values()] }, left };
}

export const isThing = (id: string) => /^(game|film|tool|skill|site|versus|course|path|voto)-/.test(id);

/** One line of history: the people of each label on one day. Things by name are not kept, only labels. */
export function weekOf(map: MapFile): Week {
  return { day: map.made.slice(0, 10), people: Object.fromEntries(Object.entries(map.nodes).flatMap(([id, n]) => (n.p && !isThing(id) ? [[id, n.p]] : []))) };
}

/** The days of the last 90, one for each day. Anything that does not have the right shape is dropped. */
export function remember(old: unknown, now: Week): Week[] {
  const oldest = Date.parse(now.day) - KEEP_DAYS * 864e5;
  const good = (Array.isArray(old) ? old : []).filter((w): w is Week => typeof w?.day === 'string' && /^\d{4}-\d\d-\d\d$/.test(w.day) && Date.parse(w.day) >= oldest && w.people !== null && typeof w.people === 'object');
  const days = new Map(good.map((w) => [w.day, { day: w.day, people: Object.fromEntries(Object.entries(w.people).filter(([, n]) => Number.isInteger(n) && n >= MIN_PEOPLE)) }]));
  days.set(now.day, now);
  return [...days.values()].sort((a, b) => (a.day < b.day ? -1 : 1));
}
