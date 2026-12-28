// Search finds every point of the map, not only the screens.
import { useMemo } from 'react';
import { AcademicCapIcon, CodeBracketIcon, FilmIcon, MapPinIcon, PuzzlePieceIcon, TagIcon } from '@heroicons/react/24/outline';
import type { Live, MenuSection } from '../kit/config.ts';
import type { World } from '../scripts/map.ts';
import { useData } from './data.ts';
import { signalsOf, withSignals } from './menu.ts';
import { short } from './rise.ts';
import { addressOf, isThing } from './way.ts';

const ICON = { home: MapPinIcon, play: PuzzlePieceIcon, watch: FilmIcon, build: CodeBracketIcon, learn: AcademicCapIcon, both: TagIcon, topic: TagIcon } satisfies Record<World, unknown>;

export function useLive(rows: MenuSection[]): Live {
  const { graph, stars } = useData();
  return useMemo(() => ({
    first: withSignals(rows, signalsOf({ graph, stars })),
    find: Object.entries(graph?.nodes ?? {}).filter(([id]) => id !== 'home').sort(([a, x], [b, y]) => Number(isThing(a)) - Number(isThing(b)) || (y.g ?? y.n ?? 0) - (x.g ?? x.n ?? 0)).map(([id, n]) => ({ id: `on ${id}`, label: n.t, group: 'On the map', to: addressOf(id), icon: ICON[n.w], about: n.g ? `${short(n.g)} stars` : n.n ? `${n.n} things` : undefined })),
  }), [rows, graph, stars]);
}
