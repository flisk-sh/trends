// GitHub stars from Ranker (its /api/v1/trends, ADR 0002 there) in the points of our map. Pure. Stars are never mixed with people (docs/adr/0005).
import { isThing, type MapFile } from './map.ts';
import { check } from './safety.ts';
import { toolId } from './shelves.ts';

/** g: stars gained on each day. */
export interface Rising { id?: string; name: string; at: string; kind?: string; stars: number; day: number; week: number; month: number; line: number[] }
export interface StarsFile { days: string[]; kinds: Record<string, number[]>; products: Rising[] }
export const NO_STARS: StarsFile = { days: [], kinds: {}, products: [] };

const whole = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n >= 0;
const list = (x: unknown, length?: number): x is number[] => Array.isArray(x) && x.every(whole) && (length === undefined || x.length === length);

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
    if (typeof p.repo !== 'string' || !/^[\w.-]+\/[\w.-]+$/.test(p.repo) || typeof p.name !== 'string' || !whole(p.stars) || !whole(p.day) || !whole(p.week) || !whole(p.month) || !list(p.line)) return [];
    if (!check(`${p.repo.replace('/', ' ')} ${p.name}`.replace(/[-_.]+/g, ' ').slice(0, 80)).ok) return [];
    const id = toolId(p.repo), kind = p.kind ? `build-${p.kind.replace('/', '-')}` : undefined;
    return [{ ...(map.nodes[id] && { id }), name: p.name, at: `https://ranker.flisk.si/${p.repo}`, ...(kind && map.nodes[kind] && { kind }), stars: p.stars, day: p.day, week: p.week, month: p.month, line: p.line }];
  });
  return { days, kinds, products };
}

export interface New { id: string; day: string }
/** What came into our catalogues, the newest first. Only things with a day of their own: tools have none. */
export const newest = (map: MapFile, most = 60): New[] => Object.entries(map.nodes).flatMap(([id, n]) => (isThing(id) && n.s ? [{ id, day: n.s }] : [])).sort((a, b) => (a.day > b.day ? -1 : a.day < b.day ? 1 : a.id < b.id ? -1 : 1)).slice(0, most);
