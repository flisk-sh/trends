// Finding a point of the map by its name, and the numbers that belong to it. Pure.
import type { LinesFile, StarsFile, Track } from '../scripts/stars.ts';
import { gained, trackOf } from './rise.ts';
import { isThing, type Graph } from './way.ts';

/** Topics before single things, a name that starts with the words before one that has them inside, and then the larger one. */
export function seek(graph: Graph, words: string, most = 12, only: (id: string) => boolean = () => true): string[] {
  const asked = words.toLowerCase().trim().split(/\s+/).filter(Boolean);
  if (!asked.length) return [];
  return Object.entries(graph.nodes).flatMap(([id, n]) => {
    if (id === 'home' || n.w === 'wait' || !only(id)) return [];
    const name = n.t.toLowerCase(), all = `${name} ${id.startsWith('tool-') ? id.slice(5).replaceAll('-', ' ') : ''}`;
    if (!asked.every((w) => all.includes(w))) return [];
    const first = asked[0] ?? '';
    return [{ id, topic: isThing(id) ? 1 : 0, start: name === asked.join(' ') ? 0 : name.startsWith(first) ? 1 : name.includes(` ${first}`) ? 2 : 3, size: n.g ?? n.n ?? 0 }];
  }).sort((a, b) => a.topic - b.topic || a.start - b.start || b.size - a.size || (a.id < b.id ? -1 : 1)).slice(0, most).map((x) => x.id);
}

const wide = (id: string) => id.split('-').slice(0, 2).join('-');
export const isWide = (id: string) => /^build-[^-]+$/.test(id);
/** The file with the lines of a product, or of the products of a kind. */
export function fileOf(graph: Graph, stars: StarsFile, id: string): string | undefined {
  const ids = isThing(id) ? (graph.near.get(id) ?? []).filter((o) => o.startsWith('build-')) : [id];
  return ids.map(wide).find((k) => stars.files.includes(k));
}

const add = (tracks: Track[]): Track => {
  const sum = (lists: number[][]) => { const n = Math.max(0, ...lists.map((l) => l.length)); return Array.from({ length: n }, (_, i) => lists.reduce((s, l) => s + (l.at(i - n) ?? 0), 0)); };
  return { d: sum(tracks.map((t) => t.d)), w: sum(tracks.map((t) => t.w)), y: tracks.reduce((n, t) => n + gained(t, 'year'), 0) };
};
/** The stars of a product, of a kind, or of everything that people build. */
export function trackFor(stars: StarsFile, files: Record<string, LinesFile>, id: string): Track | undefined {
  const gain = stars.kinds[id];
  if (gain) return trackOf(gain);
  if (id === 'build') { const all = Object.keys(stars.kinds).filter(isWide); return all.length ? add(all.map((k) => trackOf(stars.kinds[k] ?? []))) : undefined; }
  // The products without a kind are in no sum of Ranker.
  if (id === 'build-more') { const all = Object.values(files[id]?.products ?? {}); return all.length ? add(all) : undefined; }
  for (const f of Object.values(files)) { const t = f.products[id]; if (t) return t; }
  return undefined;
}
