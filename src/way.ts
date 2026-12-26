// Where one can go from a point of the map. Pure. A thing always leads on to its neighbours, so the way never ends (docs/adr/0003).
import type { MapFile, Node, Week } from '../scripts/map.ts';

export interface Graph { made: string; nodes: Record<string, Node>; near: Map<string, string[]> }

export function graphOf({ made, nodes, links }: MapFile): Graph {
  const near = new Map<string, string[]>(Object.keys(nodes).map((id) => [id, []]));
  for (const [a, b] of links) { near.get(a)?.push(b); near.get(b)?.push(a); }
  return { made, nodes, near };
}

export const addressOf = (id: string) => (id === 'home' ? '/' : `/on/${id}`);
export const isThing = (id: string) => /^(game|film|tool)-/.test(id);
const isPart = (id: string) => /^(play|watch|build)-/.test(id);
/** 0 the middle, 1 Play, 2 Puzzle, 3 Merge, 4 a game or a subject. */
export const depthOf = (id: string) => (id === 'home' ? 0 : isThing(id) || /^(about|how|made)-/.test(id) ? 4 : Math.min(3, id.split('-').length));

const ENOUGH = 7;
export function waysFrom({ nodes, near }: Graph, id: string): string[] {
  const direct = near.get(id) ?? [];
  if (id === 'home') return direct;
  const ways = direct.filter((o) => o !== 'home');
  if (isThing(id)) {
    const own = new Set([id, ...ways]);
    for (const part of ways.filter(isPart)) for (const o of near.get(part) ?? []) {
      if (isThing(o) && !own.has(o) && own.size <= ENOUGH) { own.add(o); ways.push(o); }
    }
  }
  const size = (o: string) => nodes[o]?.p ?? 0, things = (o: string) => nodes[o]?.n ?? 0;
  const sorted = ways.sort((a, b) => Number(isThing(a)) - Number(isThing(b)) || depthOf(a) - depthOf(b) || size(b) - size(a) || things(b) - things(a));
  return id.startsWith('about-') ? takeTurns(sorted, (o) => nodes[o]?.w ?? '') : sorted;
}

/** One of each group after the other, so no site hides the others. */
export function takeTurns(ids: string[], groupOf: (id: string) => string): string[] {
  const groups = new Map<string, string[]>();
  for (const id of ids) groups.set(groupOf(id), [...(groups.get(groupOf(id)) ?? []), id]);
  const lists = [...groups.values()], out: string[] = [];
  for (let i = 0; out.length < ids.length; i++) for (const l of lists) { const id = l[i]; if (id !== undefined) out.push(id); }
  return out;
}

/** Points with more behind them spread out between the ones without, so there is room for the next level. */
export function spread(ids: string[], isDeep: (id: string) => boolean): string[] {
  const deep = ids.filter(isDeep), flat = ids.filter((id) => !isDeep(id)), out: string[] = [];
  let d = 0, f = 0;
  while (out.length < ids.length) {
    const next = f >= flat.length || (d < deep.length && d / deep.length <= f / flat.length) ? deep[d++] : flat[f++];
    if (next !== undefined) out.push(next);
  }
  return out;
}

/** The way so far, after a step to `to`. Going back shortens it. */
export function stepTo(way: string[], to: string): string[] {
  const at = way.lastIndexOf(to);
  return at >= 0 ? way.slice(0, at + 1) : [...way, to].slice(-30);
}

const SITE_WORD: Partial<Record<Node['w'], string>> = { play: 'Games', watch: 'Films', build: 'Tools' };
/** Next to a subject, "Food" of the films says that it is of the films. */
export const labelNear = (nodes: Graph['nodes'], id: string, middle: string) => {
  const n = nodes[id];
  const word = n && nodes[middle]?.w === 'both' && !isThing(id) ? SITE_WORD[n.w] : undefined;
  return word ? `${word}: ${n?.t}` : n?.t ?? id;
};

export interface Change { id: string; now: number; before: number }
/** What rose and fell since a week earlier: the newest day at least 6 days before the last one. 0 is "under 5". */
export function changes(weeks: Week[]): { since: string; up: Change[]; down: Change[] } | null {
  const last = weeks.at(-1);
  const first = last && weeks.filter((w) => Date.parse(last.day) - Date.parse(w.day) >= 6 * 864e5).at(-1);
  if (!last || !first) return null;
  const all = [...new Set([...Object.keys(last.people), ...Object.keys(first.people)])].map((id) => ({ id, now: last.people[id] ?? 0, before: first.people[id] ?? 0 }));
  const by = (a: Change, b: Change) => Math.abs(b.now - b.before) - Math.abs(a.now - a.before) || (a.id < b.id ? -1 : 1);
  return { since: first.day, up: all.filter((c) => c.now > c.before).sort(by), down: all.filter((c) => c.now < c.before).sort(by) };
}
