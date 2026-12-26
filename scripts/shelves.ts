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

const listing = (l: Listing) => `https://tools.flisk.si/listing/${l.id}`;

export function toolShelves(listings: Listing[]): Shelf[] {
  return [
    { site: 'tools.flisk.si', world: 'build', top: ['build-devtools', 'Dev tools'], isOurs: false, items: listings.filter((l) => l.kind === 'tool').map((l) => ({ id: l.repo ? toolId(l.repo) : `tool-${slug(l.id)}`, title: l.name, about: l.tagline, address: listing(l), key: l.id, part: l.category })) },
    { site: 'tools.flisk.si', world: 'build', top: ['build-skills', 'Agent skills'], isOurs: false, items: listings.filter((l) => l.kind === 'skill').map((l) => ({ id: `skill-${slug(l.id)}`, title: l.name, about: l.tagline, address: listing(l), key: l.id, part: l.category })) },
  ];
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
