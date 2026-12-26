// Where one can go from a point of the map. Pure. A thing always leads on to its neighbours, so the way never ends (docs/adr/0003).
import { isThing, type MapFile, type Node, type Series, type Week } from '../scripts/map.ts';

export { isThing };

export interface Graph { made: string; nodes: Record<string, Node>; near: Map<string, string[]> }

export function graphOf({ made, nodes, links }: MapFile): Graph {
  const near = new Map<string, string[]>(Object.keys(nodes).map((id) => [id, []]));
  for (const [a, b] of links) { near.get(a)?.push(b); near.get(b)?.push(a); }
  return { made, nodes, near };
}

export const addressOf = (id: string) => (id === 'home' ? '/' : `/on/${id}`);
const isPart = (id: string) => /^(play|watch|build|learn|search|read|go)-/.test(id);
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
  const size = (o: string) => nodes[o]?.p ?? 0, things = (o: string) => nodes[o]?.n ?? 0, stars = (o: string) => nodes[o]?.g ?? 0;
  const sorted = ways.sort((a, b) => Number(isThing(a)) - Number(isThing(b)) || depthOf(a) - depthOf(b) || size(b) - size(a) || things(b) - things(a) || stars(b) - stars(a));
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

const SITE_WORD: Partial<Record<Node['w'], string>> = { play: 'Games', watch: 'Films', build: 'Tools', learn: 'Courses' };
const TOPIC_WORD: Record<string, string> = { search: 'Searches', read: 'Articles', go: 'Places' };
/** "Searches" for a topic of Search, "Games" for one of our games. */
export const wordFor = (nodes: Record<string, Node>, id: string) => TOPIC_WORD[id.split('-')[0] ?? ''] ?? SITE_WORD[nodes[id]?.w ?? 'home'];
/** Next to a subject, "Food" of the films says that it is of the films. */
export const labelNear = (nodes: Graph['nodes'], id: string, middle: string) => {
  const n = nodes[id];
  const word = n && nodes[middle]?.w === 'both' && !isThing(id) ? wordFor(nodes, id) : undefined;
  return word ? `${word}: ${n?.t}` : n?.t ?? id;
};

export type Step = 'hour' | 'day' | 'week';
export interface Line { at: string; [id: string]: string | number }

/** The rows of a chart: every hour of 2 days, every day of 30, or each day that we kept. Where there were too few people, the number is left out and the chart has a gap. */
export function linesOf(step: Step, ids: string[], series: Series, weeks: Week[], made: string): Line[] {
  const pick = (at: string, people: Record<string, number> = {}): Line => ({ at, ...Object.fromEntries(ids.flatMap((id) => (people[id] ? [[id, people[id]]] : []))) });
  if (step === 'week') return weeks.map((w) => pick(w.day.slice(5), w.people));
  const isHour = step === 'hour', size = isHour ? 36e5 : 864e5, cut = isHour ? 13 : 10;
  const by = new Map(series[step].map((s) => [s.at, s.people]));
  const end = Date.parse(isHour ? `${made.slice(0, 13)}:00:00Z` : `${made.slice(0, 10)}T00:00:00Z`);
  return Array.from({ length: isHour ? 48 : 30 }, (_, i) => new Date(end - ((isHour ? 47 : 29) - i) * size).toISOString().slice(0, cut)).map((at) => pick(isHour ? `${at.slice(5, 10)} ${at.slice(11)}:00` : at.slice(5), by.get(at)));
}

/** What is close to a topic: other topics, never single things. `top` by people and then by things, `rising` by what was gained in a week. */
export function related(graph: Graph, id: string, weeks: Week[]): { top: string[]; rising: Change[] } {
  const near = new Set<string>();
  for (const o of graph.near.get(id) ?? []) {
    if (o === 'home') continue;
    if (!isThing(o)) near.add(o);
    // One step further: what the things in here are also about, and the neighbours of the same parent.
    for (const x of graph.near.get(o) ?? []) if (!isThing(x) && x !== 'home' && x !== id && (isThing(o) || depthOf(o) < depthOf(id))) near.add(x);
  }
  const of = (o: string) => graph.nodes[o];
  const top = [...near].filter((o) => !['search', 'read', 'go'].includes(o)).sort((a, b) => (of(b)?.p ?? 0) - (of(a)?.p ?? 0) || (of(b)?.n ?? 0) - (of(a)?.n ?? 0) || (a < b ? -1 : 1));
  return { top, rising: (changes(weeks)?.up ?? []).filter((c) => near.has(c.id)) };
}

/** "26 December, 17:25 UTC". The same for everybody, because the hours of the chart are in UTC too. */
export const madeAt = (iso: string) => `${new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).replace(' at ', ', ')} UTC`;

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
