// The menu says what each screen would show first. All of it is in the files that the screens read; a file that is not there leaves its row without words.
import type { MenuItem, MenuSection, Signal } from '../kit/config.ts';
import { newest } from '../scripts/stars.ts';
import type { Data } from './data.ts';
import { laps, short } from './rise.ts';

export function signalsOf({ graph, stars }: Data): Record<string, Signal | undefined> {
  if (!graph) return {};
  const lap = stars && laps(stars, 1)[0];
  const first = lap && Object.keys(lap.places).find((id) => lap.places[id] === 1);
  const top = stars?.products.filter((p) => p.week > 0).sort((a, b) => b.week - a.week)[0];
  const month = graph.made.slice(0, 7);
  const fresh = newest({ made: graph.made, nodes: graph.nodes, links: [] }, Infinity).filter((t) => t.day.startsWith(month)).length;
  const things = (id: string): Signal | undefined => { const n = graph.nodes[id]?.n; return n ? { text: n.toLocaleString('en'), tone: 'quiet' } : undefined; };
  const leader = first && lap.gains[first] ? graph.nodes[first]?.t : undefined;
  return {
    '/race': leader ? { text: leader, tone: 'quiet' } : undefined,
    '/now': top ? { text: `+${short(top.week)} stars`, tone: 'good' } : undefined,
    '/latest': fresh ? { text: `${fresh} this month`, tone: 'good' } : undefined,
    '/on/play': things('play'), '/on/watch': things('watch'), '/on/build': things('build'), '/on/learn': things('learn'),
  };
}

export const withSignals = (sections: MenuSection[], said: Record<string, Signal | undefined>): MenuSection[] =>
  sections.map((s) => ({ ...s, items: s.items.map((i: MenuItem) => ({ ...i, signal: i.to ? said[i.to] : undefined })) }));
