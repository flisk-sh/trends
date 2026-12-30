// The two questions of every screen, always in view: what do you look for, and over which time.
import { useMemo, useRef } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack';
import { Text } from '@astryxdesign/core/Text';
import { Typeahead, type SearchableItem } from '@astryxdesign/core/Typeahead';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline';
import { go, useRoute } from '../kit/router.ts';
import { Mic } from './Mic.tsx';
import { isPeriod, short, WHEN, type Period } from './rise.ts';
import { seek } from './seek.ts';
import { addressOf, isThing, wordFor, type Graph } from './way.ts';

/** What a point is, for a list of found ones. */
export function whatIs(graph: Graph, id: string): string {
  const n = graph.nodes[id];
  if (!n) return '';
  // Two products can have one name, so the owner is next to it.
  const owner = /^By (\S+), on GitHub/.exec(n.d ?? '')?.[1];
  if (n.g !== undefined) return [owner, `${short(n.g)} stars`].filter(Boolean).join(', ');
  if (isThing(id)) return { play: 'Game', watch: 'Film', learn: 'Course' }[n.w as string] ?? 'Tool';
  if (n.w === 'topic') return wordFor(graph.nodes, id) ?? '';
  return `${n.n ?? 0} ${{ play: 'games', watch: 'films', learn: 'courses', build: 'tools' }[n.w as string] ?? 'things'}`;
}
export const found = (graph: Graph, words: string, only?: (id: string) => boolean): SearchableItem[] => seek(graph, words, 12, only).map((id) => ({ id, label: graph.nodes[id]?.t ?? id, auxiliaryData: whatIs(graph, id) }));
export const Found = ({ item }: { item: SearchableItem }) => <HStack gap={3} vAlign="center" hAlign="between" width="100%"><Text maxLines={1}>{item.label}</Text><Text type="supporting" color="secondary">{String(item.auxiliaryData ?? '')}</Text></HStack>;

// The time stays while somebody goes from one topic to the next.
let last: Period = 'week';
export function usePeriod(): [Period, (p: Period) => void] {
  const { path, query } = useRoute();
  const asked = query.get('by');
  if (isPeriod(asked)) last = asked;
  return [last, (p) => { last = p; query.set('by', p); go(`${path}?${query.toString()}`, { replace: true }); }];
}

export function When() {
  const [period, setPeriod] = usePeriod();
  return <SegmentedControl label="Over which time" value={period} onChange={(p) => { if (isPeriod(p)) setPeriod(p); }}>{WHEN.map((w) => <SegmentedControlItem key={w.value} value={w.value} label={w.label} />)}</SegmentedControl>;
}

/** `hasTime`: there are numbers on the page that change with it. A choice that changes nothing would only confuse. */
export function Ask({ graph, hasTime, hasAutoFocus }: { graph: Graph; hasTime: boolean; hasAutoFocus?: boolean }) {
  const isPhone = useMediaQuery('(max-width: 767px)');
  const source = useMemo(() => ({ search: (words: string) => found(graph, words), bootstrap: () => [] }), [graph]);
  const around = useRef<HTMLDivElement>(null);
  const field = (
    <VStack>
    <VStack id="voice-say" />
    <HStack ref={around} gap={1} vAlign="center" maxWidth={568}>
    <StackItem size="fill"><Typeahead label="Search" isLabelHidden hasAutoFocus={hasAutoFocus} placeholder={isPhone ? 'Search a tool or a topic' : 'Search a topic, a tool or an MCP server'} startIcon={MagnifyingGlassIcon} size="lg" width="100%" maxMenuItems={12}
      searchSource={source} value={null} onChange={(item) => { if (item) go(addressOf(item.id)); }} renderItem={(item) => <Found item={item} />} emptySearchText="Nothing with this name. Try one word, such as MCP, Puzzle or Space." /></StackItem>
    <Mic around={around} />
    </HStack>
    </VStack>
  );
  if (isPhone) return <VStack gap={3}>{field}{hasTime && <When />}</VStack>;
  return <HStack gap={3} vAlign="center"><StackItem size="fill">{field}</StackItem>{hasTime && <When />}</HStack>;
}
