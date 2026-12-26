// Topics over time: choose up to four, by hour, by day or by week, and what is close to them. The choice is in the address.
import { lazy, Suspense, useMemo } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { Tokenizer } from '@astryxdesign/core/Tokenizer';
import { createStaticSource } from '@astryxdesign/core/Typeahead';
import { ChartBarIcon } from '@heroicons/react/24/outline';
import { Page } from '../../kit/Page.tsx';
import { go, useRoute } from '../../kit/router.ts';
import { Empty, Failed, LoadingRows } from '../../kit/states.tsx';
import { load, useData } from '../data.ts';
import { addressOf, changes, isThing, linesOf, madeAt, related, type Change, type Graph, type Step } from '../way.ts';

const Chart = lazy(() => import('../../kit/Chart.tsx'));
const MOST = 4;
const STEPS: { value: Step; label: string; says: string }[] = [
  { value: 'hour', label: 'By hour', says: 'People in each hour of the last 2 days, in UTC' },
  { value: 'day', label: 'By day', says: 'People on each of the last 30 days' },
  { value: 'week', label: '90 days', says: 'People in the 7 days before each day' },
];
const SITE: Record<string, string> = { play: 'Games', watch: 'Films', build: 'Tools', both: 'Subject' };
const nameOf = (graph: Graph, id: string) => graph.nodes[id]?.t ?? id;
const under = (n: number) => (n ? String(n) : 'under 5');

function Changes({ graph, title, rows, none }: { graph: Graph; title: string; rows: Change[]; none: string }) {
  const known = rows.filter((c) => graph.nodes[c.id]).slice(0, 6);
  return (
    <VStack gap={2}>
      <Heading level={2}>{title}</Heading>
      {known.length ? <List hasDividers>{known.map((c) => <ListItem key={c.id} label={nameOf(graph, c.id)} href={addressOf(c.id)} endContent={<Text color="secondary" hasTabularNumbers>{under(c.before)} to {under(c.now)}</Text>} />)}</List> : <Text color="secondary">{none}</Text>}
    </VStack>
  );
}

export default function Time() {
  const { graph, weeks = [], series = { hour: [], day: [] }, error } = useData();
  const { query } = useRoute();
  const isPhone = useMediaQuery('(max-width: 767px)');
  const source = useMemo(() => createStaticSource(Object.entries(graph?.nodes ?? {}).filter(([id, n]) => id !== 'home' && n.w !== 'wait' && n.w !== 'build' && !isThing(id))
    .sort((a, b) => (b[1].p ?? 0) - (a[1].p ?? 0) || (b[1].n ?? 0) - (a[1].n ?? 0)).map(([id, n]) => ({ id, label: n.t, auxiliaryData: SITE[n.w] ?? '' }))), [graph]);
  const title = 'Over time', about = 'Type a topic to add its line. Up to four.';
  if (error) return <Page title={title}><Failed message={error} onRetry={() => void load()} /></Page>;
  if (!graph) return <Page title={title} about={about}><LoadingRows label="Loading the numbers" /></Page>;

  const step = STEPS.find((s) => s.value === query.get('by')) ?? { value: 'day' as const, label: '', says: 'People on each of the last 30 days' };
  const asked = (query.get('topics') ?? 'play,watch').split(',').filter((id) => graph.nodes[id]);
  const topics = [...new Set(asked)].slice(0, MOST);
  const show = (next: { topics?: string[]; by?: string }) => go(`/time?topics=${(next.topics ?? topics).join(',')}&by=${next.by ?? step.value}`, { replace: true });
  // 48 hours do not fit on a phone.
  const isShort = isPhone && step.value === 'hour';
  const says = isShort ? 'People in each hour of the last 24, in UTC' : step.says;
  const rows = linesOf(step.value, topics, series, weeks, graph.made).slice(isShort ? -24 : 0);
  const enough = rows.filter((r) => Object.keys(r).length > 1).length;
  // Without a topic to look at, a name can be in two sites: "Food (Films)".
  const label = (id: string) => (topics.some((o) => o !== id && nameOf(graph, o) === nameOf(graph, id)) ? `${nameOf(graph, id)} (${SITE[graph.nodes[id]?.w ?? '']})` : nameOf(graph, id));
  const change = changes(weeks);
  const first = topics[0];
  const close = first ? related(graph, first, weeks) : null;

  return (
    <Page title={title} about={about} width="mixed" bar={(
      <HStack gap={4} vAlign="center" wrap="wrap">
        <Tokenizer label="Topics" isLabelHidden placeholder={topics.length < MOST ? 'Add a topic' : ''} maxEntries={MOST} hasEntriesOnFocus searchSource={source} width={420}
          value={topics.map((id) => ({ id, label: label(id), auxiliaryData: SITE[graph.nodes[id]?.w ?? ''] ?? '' }))} onChange={(items) => show({ topics: items.map((i) => i.id) })}
          renderItem={(i) => <HStack gap={3} vAlign="center" hAlign="between" width="100%"><Text maxLines={1}>{i.label}</Text><Text type="supporting" color="secondary">{i.auxiliaryData}</Text></HStack>} />
        <SegmentedControl label="How fine" value={step.value} onChange={(by) => show({ by })}>{STEPS.map((s) => <SegmentedControlItem key={s.value} value={s.value} label={s.label} />)}</SegmentedControl>
      </HStack>
    )}>
      <VStack gap={8}>
        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={1}><Heading level={2}>{says}</Heading><Text type="supporting" color="secondary">A gap means fewer than 5 people. Hours and days with too few are never shown. Counted until {madeAt(graph.made)}.</Text></VStack>
            {topics.length === 0
              ? <Empty icon={ChartBarIcon} title="Choose a topic" message="Type a word above, such as Puzzle, Space or History." />
              : enough === 0
                ? <Empty icon={ChartBarIcon} title="Not enough people yet" message={`No ${step.value === 'hour' ? 'hour' : 'day'} had 5 different people for ${topics.map(label).join(', ')}.`} action={<Link href="/">Look around on the map</Link>} />
                : <Suspense fallback={<Skeleton height={300} />}><Chart label={says} height={300} kind={step.value === 'hour' || enough < 3 ? 'bar' : 'line'} series={topics.map((id) => ({ key: id, label: label(id) }))} rows={rows} /></Suspense>}
          </VStack>
        </Card>
        {first && close && (
          <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
            <VStack gap={2}>
              <Heading level={2}>Close to {label(first)}</Heading>
              <List hasDividers>{close.top.slice(0, 6).map((id) => <ListItem key={id} label={nameOf(graph, id)} description={SITE[graph.nodes[id]?.w ?? '']} href={addressOf(id)} endContent={<Text color="secondary" hasTabularNumbers>{graph.nodes[id]?.p ? `${graph.nodes[id]?.p} people` : `${graph.nodes[id]?.n ?? 0} things`}</Text>} />)}</List>
            </VStack>
            <Changes graph={graph} title={`Rising close to ${label(first)}`} rows={close.rising} none={change ? 'Nothing close to it rose this week.' : 'After a week of counting, this says what rises.'} />
          </Grid>
        )}
        {change && <Grid columns={{ minWidth: 280, max: 2 }} gap={6}><Changes graph={graph} title="Rising everywhere" rows={change.up} none="Nothing rose this week." /><Changes graph={graph} title="Falling everywhere" rows={change.down} none="Nothing fell this week." /></Grid>}
      </VStack>
    </Page>
  );
}
