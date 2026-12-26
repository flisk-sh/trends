// The sites whose things all go on the map in the same way: a shelf has a name, parts, and things in the parts (docs/adr/0004).
// Pure: scripts/collect.ts reads the files, this says what they mean.
import type { World } from './map.ts';

export interface Item {
  id: string;
  title: string;
  about?: string;
  address: string;
  /** What Analytics counts: the part of the address that names it. Left out for a thing without a page of its own on our site. */
  key?: string;
  part?: string;
  /** Other points it belongs next to, if they are on the map. */
  near?: string[];
  /** A part of another shelf that it is also in: "build-agents-mcp". */
  also?: string;
  subject?: string;
  /** When it came, if the site says so. */
  day?: string;
}
export interface Shelf {
  site: string;
  world: World;
  /** The id and the name of the shelf, under its world. */
  top: [string, string];
  items: Item[];
  /** Whether a single thing may have a number of people: only our own work, never the work of one person (docs/adr/0004). */
  isOurs: boolean;
}

export const slug = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** One product has one point, whichever site lists it. */
export const toolId = (repo: string) => { const [owner = '', name = ''] = repo.split('/'); return `tool-${slug(owner)}--${slug(name)}`; };

export interface Listing { kind: string; id: string; name: string; tagline?: string; category: string; repo?: string }
export interface Tab { id: string; name: string; blurb?: string; tools: string[] }
export interface Lesson { id: string; title: string; text?: string; description?: string; outcome?: string }
export interface Site { id: string; title: string; url: string; kind: string; what?: string; posted?: string }

/** Our own apps, as in the catalogue of Flisk Tools. */
export interface App { kind: string; id: string; name: string; tagline?: string; repo?: string; url: string; mcp?: unknown }
/** The server.json of an MCP server of ours. */
export interface Server { name: string; title: string; description: string; websiteUrl: string }

const listing = (l: Listing) => `https://tools.flisk.si/listing/${l.id}`;

export function toolShelves(listings: Listing[]): Shelf[] {
  return [
    { site: 'tools.flisk.si', world: 'build', top: ['build-devtools', 'Dev tools'], isOurs: false, items: listings.filter((l) => l.kind === 'tool').map((l) => ({ id: l.repo ? toolId(l.repo) : `tool-${slug(l.id)}`, title: l.name, about: l.tagline, address: listing(l), key: l.id, part: l.category })) },
    { site: 'tools.flisk.si', world: 'build', top: ['build-skills', 'Agent skills'], isOurs: false, items: listings.filter((l) => l.kind === 'skill').map((l) => ({ id: `skill-${slug(l.id)}`, title: l.name, about: l.tagline, address: listing(l), key: l.id, part: l.category })) },
  ];
}

/** What we made ourselves. Its MCP servers are also with all the other MCP servers. */
export function ownShelf(apps: App[], servers: Server[]): Shelf {
  const also = 'build-agents-mcp', https = (url: string) => /^https:\/\//.test(url);
  const items: Item[] = [
    ...apps.filter((a) => a.kind === 'app' && https(a.url)).map((a) => ({ id: toolId(a.repo ?? `flisk-sh/${a.id}`), title: a.name, about: a.tagline, address: a.url, key: a.id, ...(a.mcp ? { also } : {}) })),
    ...servers.filter((s) => https(s.websiteUrl)).map((s) => ({ id: toolId(`flisk-sh/${s.name.split('/').at(-1)}`), title: s.title, about: s.description, address: s.websiteUrl, also })),
  ];
  return { site: 'tools.flisk.si', world: 'build', top: ['build-flisk', 'Made by Flisk'], isOurs: true, items: [...new Map(items.map((i) => [i.id, i])).values()] };
}

/** A product that Voto lists itself, from its own file. */
export interface Listed { name: string; tagline?: string; website_url: string }
/** A product that launched on Voto, on the day it did. */
export interface Launched { listing_id: string; name: string; tagline?: string; day: string }

/** The launches on the public boards of Voto, for the days that were read again and the older ones as they were. Only names: never a
 *  vote, a place, a score or the order of the board (docs/adr/0006). */
export function readLaunches(before: unknown, boards: { day: string; board: unknown }[], today: string): Launched[] {
  const good = (x: Partial<Launched> | null, day?: unknown): Launched[] => (typeof x?.listing_id === 'string' && /^[0-9a-f-]{36}$/.test(x.listing_id) && typeof x.name === 'string' && x.name && typeof day === 'string' && /^\d{4}-\d\d-\d\d$/.test(day)
    ? [{ listing_id: x.listing_id, name: x.name.slice(0, 80), ...(typeof x.tagline === 'string' && { tagline: x.tagline.slice(0, 120) }), day }] : []);
  const read = new Set(boards.map((b) => b.day)), oldest = Date.parse(today) - 90 * 864e5;
  const kept = (Array.isArray(before) ? before as Partial<Launched>[] : []).flatMap((l) => good(l, l?.day)).filter((l) => !read.has(l.day) && Date.parse(l.day) >= oldest);
  const now = boards.flatMap(({ day, board }) => { const list = (board as { launches?: unknown } | null)?.launches; return (Array.isArray(list) ? list as Partial<Launched>[] : []).flatMap((l) => good(l, day)); });
  return [...kept, ...now].sort((a, b) => (a.day > b.day ? -1 : a.day < b.day ? 1 : a.name < b.name ? -1 : 1));
}

/** `known`: the points that we have already, by their plain name, so one product is not on the map twice. */
export function votoShelf(launches: Launched[], listed: Listed[], known: Map<string, string>): Shelf {
  const idOf = (name: string) => known.get(plainName(name)) ?? `voto-${slug(name)}`;
  const items: Item[] = [
    ...launches.map((l) => ({ id: idOf(l.name), title: l.name, about: l.tagline, address: `https://voto.flisk.si/listings/${l.listing_id}`, day: l.day, part: 'Launched' })),
    ...listed.filter((l) => /^https:\/\//.test(l.website_url)).map((l) => ({ id: idOf(l.name), title: l.name, about: l.tagline, address: l.website_url, ...(launches.length && { part: 'Listed' }) })),
  ];
  return { site: 'voto.flisk.si', world: 'build', top: ['build-voto', 'On Voto'], isOurs: false, items: items.filter((i, at) => items.findIndex((o) => o.id === i.id) === at) };
}
export const plainName = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
/** Names that belong to one product only. With two of the same name nobody can say which one is meant. */
export function onlyNames(all: [string, string][]): Map<string, string> {
  const ids = new Map<string, Set<string>>();
  for (const [name, id] of all) { const key = plainName(name); ids.set(key, (ids.get(key) ?? new Set()).add(id)); }
  return new Map([...ids].flatMap(([name, set]) => (set.size === 1 ? [[name, [...set][0] ?? ''] as [string, string]] : [])));
}

export function compareShelf(tabs: Tab[], names: Record<string, { name: string }>, listings: Listing[]): Shelf {
  const plain = (s: string) => s.toLowerCase().replace(/^docker /, '').replace(/[^a-z0-9]/g, '');
  const known = new Map(listings.filter((l) => l.kind === 'tool').map((l) => [plain(l.name), l.repo ? toolId(l.repo) : `tool-${slug(l.id)}`]));
  return {
    site: 'cmd.flisk.si', world: 'build', top: ['build-compare', 'Side by side'], isOurs: true,
    // The overview is the home page, which people also open for no reason of its own.
    items: tabs.filter((t) => t.id !== 'overview').map((t) => ({ id: `versus-${t.id}`, title: `${t.name}, side by side`, about: t.blurb, address: `https://cmd.flisk.si/${t.id}/`, key: t.id, near: t.tools.flatMap((x) => known.get(plain(names[x]?.name ?? '')) ?? []) })),
  };
}

export function learnShelf(courses: Lesson[], ai: Lesson[], paths: Lesson[]): Shelf {
  const item = (kind: 'courses' | 'paths', part: string) => (l: Lesson): Item => ({ id: `${kind === 'paths' ? 'path' : 'course'}-${l.id}`, title: l.title, about: l.text ?? l.description ?? l.outcome, address: `https://learn.flisk.si/${kind}/${l.id}`, key: `${kind}/${l.id}`, part });
  return { site: 'learn.flisk.si', world: 'learn', top: ['learn', 'Learn'], isOurs: true, items: [...courses.map(item('courses', 'Courses')), ...ai.map(item('courses', 'AI engineering')), ...paths.map(item('paths', 'Paths'))] };
}

const SITE_KIND: Record<string, string> = { '3d': '3D scenes', av: 'Video and sound', ui: 'Interfaces', visuals: 'Visuals', agents: 'Agents', engineering: 'Engineering', more: 'More' };
/** The games of that list are in our games catalogue already, and a test of a model is not something to use. */
export const websiteShelf = (sites: Site[]): Shelf => ({
  site: 'websites.flisk.si', world: 'build', top: ['build-websites', 'Websites made with AI'], isOurs: false,
  items: sites.filter((s) => SITE_KIND[s.kind] && /^https:\/\//.test(s.url)).map((s) => ({ id: `site-${slug(s.id)}`, title: s.title, about: s.what, address: s.url, day: s.posted, part: SITE_KIND[s.kind], ...(s.kind === '3d' && { subject: '3d' }) })),
});
