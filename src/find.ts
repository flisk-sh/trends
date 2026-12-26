// Search finds every point of the map, not only the screens.
import { useMemo } from 'react';
import { AcademicCapIcon, CodeBracketIcon, FilmIcon, MapPinIcon, PuzzlePieceIcon, TagIcon } from '@heroicons/react/24/outline';
import type { Live } from '../kit/config.ts';
import type { World } from '../scripts/map.ts';
import { useData } from './data.ts';
import { addressOf } from './way.ts';

const ICON = { home: MapPinIcon, play: PuzzlePieceIcon, watch: FilmIcon, build: CodeBracketIcon, learn: AcademicCapIcon, both: TagIcon, wait: MapPinIcon } satisfies Record<World, unknown>;

export function useLive(): Live {
  const { graph } = useData();
  return useMemo(() => ({
    find: Object.entries(graph?.nodes ?? {}).filter(([id]) => id !== 'home').map(([id, n]) => ({ id: `on ${id}`, label: n.t, group: 'On the map', to: addressOf(id), icon: ICON[n.w], about: n.n ? `${n.n} things` : undefined })),
  }), [graph]);
}
