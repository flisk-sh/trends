// What is new: the things that came into our catalogues, month by month, and the newest ones.
import { lazy, Suspense, useState } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { List, ListItem } from '@astryxdesign/core/List';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Page } from '../../kit/Page.tsx';
import { Failed, LoadingRows } from '../../kit/states.tsx';
import { newest } from '../../scripts/stars.ts';
import { load, useData } from '../data.ts';
import { addressOf } from '../way.ts';

const Chart = lazy(() => import('../../kit/Chart.tsx'));
const KINDS = [{ key: 'film', label: 'Films' }, { key: 'game', label: 'Games' }, { key: 'site', label: 'Websites made with AI' }];
const kindOf = (id: string) => id.split('-')[0] ?? '';

/** The last twelve months, with a number for each kind. */
export function months(things: { id: string; day: string }[], now: string) {
  const start = new Date(`${now.slice(0, 7)}-01T00:00:00Z`);
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(start);
    d.setUTCMonth(d.getUTCMonth() - (11 - i));
    const key = d.toISOString().slice(0, 7);
    return { at: d.toLocaleDateString('en', { month: 'short', timeZone: 'UTC' }), ...Object.fromEntries(KINDS.map((k) => [k.key, things.filter((t) => kindOf(t.id) === k.key && t.day.startsWith(key)).length])) };
  });
}

export default function New() {
  const { graph, error } = useData();
  const [kind, setKind] = useState('all');
  const title = 'What is new', about = 'What came into our catalogues. A film counts in the month it was published.';
  if (error) return <Page title={title}><Failed message={error} onRetry={() => void load()} /></Page>;
  if (!graph) return <Page title={title} about={about}><LoadingRows label="Loading what is new" /></Page>;
  const all = newest({ made: graph.made, nodes: graph.nodes, links: [] }, Infinity);
  const shown = all.filter((t) => kind === 'all' || kindOf(t.id) === kind).slice(0, 30);
  return (
    <Page title={title} about={about} width="mixed">
      <VStack gap={8}>
        <Card padding={5}>
          <VStack gap={4}><Heading level={2}>The last twelve months</Heading><Suspense fallback={<Skeleton height={260} />}><Chart kind="bar" label="New films, games and websites in each month" series={KINDS} rows={months(all, graph.made)} /></Suspense></VStack>
        </Card>
        <VStack gap={4}>
          <Heading level={2}>The newest</Heading>
          <SegmentedControl label="Show" value={kind} onChange={setKind}><SegmentedControlItem value="all" label="All" />{KINDS.map((k) => <SegmentedControlItem key={k.key} value={k.key} label={k.key === 'site' ? 'Websites' : k.label} />)}</SegmentedControl>
          <List hasDividers>{shown.map((t) => <ListItem key={t.id} label={graph.nodes[t.id]?.t ?? t.id} description={KINDS.find((k) => k.key === kindOf(t.id))?.label} href={addressOf(t.id)} endContent={<Text color="secondary" hasTabularNumbers>{new Date(`${t.day}T00:00:00Z`).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })}</Text>} />)}</List>
        </VStack>
      </VStack>
    </Page>
  );
}
