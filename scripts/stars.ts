// GitHub stars from Ranker (its /api/v1/trends, ADR 0002 there) in the points of our map. Pure. Stars are never mixed with people (docs/adr/0005).
import { isThing, type MapFile } from './map.ts';
import { mayShowRepo } from './safety.ts';
import { toolId } from './shelves.ts';

/** g: stars gained on each day. */
export interface Rising { id?: string; name: string; at: string; kind?: string; stars: number; day: number; week: number; month: number; year: number; line: number[] }
export interface StarsFile { days: string[]; kinds: Record<string, number[]>; products: Rising[]; /** The wide kinds that have a file with a line for each product. */ files: string[] }
export const NO_STARS: StarsFile = { days: [], kinds: {}, products: [], files: [] };

/** s: stars now. d: gained on each of the last 30 days. w: in each of the last 52 weeks. Both end on the last day, and are shorter for what we know for a shorter time. */
export interface Track { s?: number; d: number[]; w: number[]; /** The whole year, when it is a sum of things that we know for different times. */ y?: number }
export interface LinesFile { day: string; products: Record<string, Track> }

const whole = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const list = (x: unknown, length?: number): x is number[] => Array.isArray(x) && x.every(whole) && (length === undefined || x.length === length);

/** Ranker began in the middle of November 2026. The days before have almost nothing, and "first for 12 weeks" would be made of them. So the
 *  days start with the first one that has at least a tenth of an ordinary day. */
export function firstRealDay(totals: number[]): number {
  const recent = totals.slice(-30).sort((a, b) => a - b), usual = recent[Math.floor(recent.length * 0.75)] ?? 0;
  return Math.max(0, totals.findIndex((n) => n > 0 && n >= usual / 10));
}

export function readStars(raw: unknown, map: MapFile): StarsFile {
  const r = (raw ?? {}) as { days?: unknown; kinds?: unknown; products?: unknown };
  const days = (Array.isArray(r.days) ? r.days : []).filter((d): d is string => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d));
  if (!days.length) return NO_STARS;
  const kinds: Record<string, number[]> = {};
  const add = (id: string, gain: number[]) => { if (map.nodes[id]) kinds[id] = (kinds[id] ?? gain.map(() => 0)).map((n, i) => n + (gain[i] ?? 0)); };
  for (const [kind, v] of Object.entries((r.kinds ?? {}) as Record<string, { gain?: unknown }>)) {
    if (!/^[a-z0-9-]+\/[a-z0-9-]+$/.test(kind) || !list(v?.gain, days.length)) continue;
    add(`build-${kind.replace('/', '-')}`, v.gain);
    add(`build-${kind.split('/')[0]}`, v.gain);
  }
  const products = (Array.isArray(r.products) ? r.products : []).flatMap((p: Partial<Rising> & { repo?: string }): Rising[] => {
    if (typeof p.repo !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(p.repo) || typeof p.name !== 'string' || !whole(p.stars) || !whole(p.day) || !whole(p.week) || !whole(p.month) || !whole(p.year ?? p.month) || !list(p.line)) return [];
    if (!mayShowRepo(p.repo, p.name)) return [];
    const id = toolId(p.repo), kind = p.kind ? `build-${p.kind.replace('/', '-')}` : undefined;
    return [{ ...(map.nodes[id] && { id }), name: p.name, at: `https://ranker.flisk.si/${p.repo}`, ...(kind && map.nodes[kind] && { kind }), stars: p.stars, day: p.day, week: p.week, month: p.month, year: p.year ?? p.month, line: p.line }];
  });
  const start = firstRealDay(days.map((_, i) => Object.entries(kinds).reduce((n, [id, g]) => n + (id.split('-').length === 2 ? g[i] ?? 0 : 0), 0)));
  return { days: days.slice(start), kinds: Object.fromEntries(Object.entries(kinds).map(([id, g]) => [id, g.slice(start)])), products, files: [] };
}

/** The products of Ranker (its /api/v1/trends/products) in one file for each wide kind. Writes the stars of each product on the map. */
export function readLines(raw: unknown, map: MapFile): Record<string, LinesFile> {
  const r = (raw ?? {}) as { day?: unknown; products?: unknown }, out: Record<string, LinesFile> = {};
  if (typeof r.day !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(r.day)) return out;
  const kindOf = new Map<string, string>();
  for (const [a, b] of map.links) if (/^build-/.test(a) && b.startsWith('tool-') && !OTHER_SHELVES.test(a)) kindOf.set(b, a);
  for (const [repo, v] of Object.entries((r.products ?? {}) as Record<string, Partial<Track>>)) {
    const id = toolId(repo), node = map.nodes[id], kind = kindOf.get(id);
    if (!node || !kind || !whole(v?.s) || !list(v.d) || !list(v.w)) continue;
    node.g = v.s;
    (out[kind.split('-').slice(0, 2).join('-')] ??= { day: r.day, products: {} }).products[id] = { s: v.s, d: v.d.slice(-30), w: v.w.slice(-52) };
  }
  return out;
}
/** Shelves of Flisk Tools and our own list: a product in them is in its kind of Ranker too. */
const OTHER_SHELVES = /^build-(devtools|skills|flisk|compare|websites|voto)(-|$)/;

export interface New { id: string; day: string }
/** What came into our catalogues, the newest first. Only things with a day of their own: tools have none. */
export const newest = (map: MapFile, most = 60): New[] => Object.entries(map.nodes).flatMap(([id, n]) => (isThing(id) && n.s ? [{ id, day: n.s }] : [])).sort((a, b) => (a.day > b.day ? -1 : a.day < b.day ? 1 : a.id < b.id ? -1 : 1)).slice(0, most);
