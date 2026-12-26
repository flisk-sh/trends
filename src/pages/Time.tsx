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
import { NO_STARS } from '../../scripts/stars.ts';
import { load, useData } from '../data.ts';
import { short, starChanges } from '../rise.ts';
import { addressOf, changes, isThing, linesOf, starLines, madeAt, related, type Change, type Graph, type Step } from '../way.ts';

const Chart = lazy(() => import('../../kit/Chart.tsx'));
const MOST = 4;
const STEPS: { value: Step; label: string; says: string }[] = [
  { value: 'hour', label: 'By hour', says: 'People in each hour of the last 2 days, in UTC' },
  { value: 'day', label: 'By day', says: 'People on each of the last 30 days' },
  { value: 'week', label: '90 days', says: 'People in the 7 days before each day' },
];
const STAR_STEPS: typeof STEPS = [{ value: 'day', label: '30 days', says: 'GitHub stars gained on each of the last 30 days' }, { value: 'week', label: 'All days', says: 'GitHub stars gained on each day that Ranker has, at most 90' }];
const SITE: Record<string, string> = { play: 'Games', watch: 'Films', build: 'Tools', learn: 'Courses', both: 'Subject' };
const nameOf = (graph: Graph, id: string) => graph.nodes[id]?.t ?? id;
const under = (n: number) => (n ? String(n) : 'under 5');

function Changes({ graph, title, rows, none, say = under }: { graph: Graph; title: string; rows: Change[]; none: string; say?: (n: number) => string }) {
  const known = rows.filter((c) => graph.nodes[c.id]).slice(0, 6);
  return (
    <VStack gap={2}>
      <Heading level={2}>{title}</Heading>
      {known.length ? <List hasDividers>{known.map((c) => <ListItem key={c.id} label={nameOf(graph, c.id)} href={addressOf(c.id)} endContent={<Text color="secondary" hasTabularNumbers>{say(c.before)} to {say(c.now)}</Text>} />)}</List> : <Text color="secondary">{none}</Text>}
    </VStack>
  );
}

export default function Time() {
  const { graph, weeks = [], series = { hour: [], day: [] }, stars = NO_STARS, error } = useData();
  const { query } = useRoute();
  const hasPeople = series.hour.length + series.day.length > 0 || weeks.some((w) => Object.keys(w.people).length > 0);
  // Before enough people came there is nothing to see in their chart, so the page opens with the stars.
  const isStars = stars.days.length > 0 && (query.get('of') ?? (hasPeople ? 'people' : 'stars')) === 'stars';
  const isPhone = useMediaQuery('(max-width: 767px)');
  const source = useMemo(() => createStaticSource(Object.entries(graph?.nodes ?? {}).filter(([id, n]) => id !== 'home' && n.w !== 'wait' && !isThing(id) && (!isStars || stars.kinds[id]))
    .sort((a, b) => (b[1].p ?? 0) - (a[1].p ?? 0) || (b[1].n ?? 0) - (a[1].n ?? 0)).map(([id, n]) => ({ id, label: n.t, auxiliaryData: SITE[n.w] ?? '' }))), [graph, isStars, stars]);
  const title = 'Over time', about = 'Type a topic to add its line. Up to four.';
  if (error) return <Page title={title}><Failed message={error} onRetry={() => void load()} /></Page>;
  if (!graph) return <Page title={title} about={about}><LoadingRows label="Loading the numbers" /></Page>;

  const step = (isStars ? STAR_STEPS : STEPS).find((s) => s.value === query.get('by')) ?? (isStars ? STAR_STEPS[0] : undefined) ?? { value: 'day' as const, label: '', says: 'People on each of the last 30 days' };
  const asked = (query.get('topics') ?? (isStars ? 'build-agents,build-models,build-apps,build-code' : 'play,watch')).split(',').filter((id) => graph.nodes[id] && (!isStars || stars.kinds[id]));
  const topics = [...new Set(asked)].slice(0, MOST);
  const show = (next: { topics?: string[]; by?: string }) => go(`/time?of=${isStars ? 'stars' : 'people'}&topics=${(next.topics ?? topics).join(',')}&by=${next.by ?? step.value}`, { replace: true });
  // 48 hours do not fit on a phone.
  const isShort = isPhone && step.value === 'hour';
  const says = isShort ? 'People in each hour of the last 24, in UTC' : step.says;
  const rows = isStars ? starLines(stars, topics, step.value === 'week' ? 90 : 30) : linesOf(step.value, topics, series, weeks, graph.made).slice(isShort ? -24 : 0);
  const enough = rows.filter((r) => Object.keys(r).length > 1).length;
  // Without a topic to look at, a name can be in two sites: "Food (Films)".
  const label = (id: string) => (topics.some((o) => o !== id && nameOf(graph, o) === nameOf(graph, id)) ? `${nameOf(graph, id)} (${SITE[graph.nodes[id]?.w ?? '']})` : nameOf(graph, id));
  const change = isStars ? starChanges(stars) : changes(weeks);
  const first = topics[0];
  const close = first ? related(graph, first, weeks) : null;

  return (
    <Page title={title} about={about} width="mixed" bar={(
      <HStack gap={4} vAlign="center" wrap="wrap">
        <Tokenizer label="Topics" isLabelHidden placeholder={topics.length < MOST ? 'Add a topic' : ''} maxEntries={MOST} hasEntriesOnFocus searchSource={source} width={420}
          value={topics.map((id) => ({ id, label: label(id), auxiliaryData: SITE[graph.nodes[id]?.w ?? ''] ?? '' }))} onChange={(items) => show({ topics: items.map((i) => i.id) })}
          renderItem={(i) => <HStack gap={3} vAlign="center" hAlign="between" width="100%"><Text maxLines={1}>{i.label}</Text><Text type="supporting" color="secondary">{i.auxiliaryData}</Text></HStack>} />
        <SegmentedControl label="What to count" value={isStars ? 'stars' : 'people'} onChange={(of) => go(`/time?of=${of}`, { replace: true })}><SegmentedControlItem value="people" label="People" /><SegmentedControlItem value="stars" label="GitHub stars" /></SegmentedControl>
        <SegmentedControl label="How fine" value={step.value} onChange={(by) => show({ by })}>{(isStars ? STAR_STEPS : STEPS).map((s) => <SegmentedControlItem key={s.value} value={s.value} label={s.label} />)}</SegmentedControl>
      </HStack>
    )}>
      <VStack gap={8}>
        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={1}><Heading level={2}>{says}</Heading><Text type="supporting" color="secondary">{isStars ? `Products that Ranker looks at, until ${stars.days.at(-1)}. Stars are not visits to Flisk.` : `A gap means fewer than 5 people. Hours and days with too few are never shown. Counted until ${madeAt(graph.made)}.`}</Text></VStack>
            {topics.length === 0
              ? <Empty icon={ChartBarIcon} title="Choose a topic" message="Type a word above, such as Puzzle, Space or History." />
              : enough === 0
                ? <Empty icon={ChartBarIcon} title="Not enough people yet" message={`No ${step.value === 'hour' ? 'hour' : 'day'} had 5 different people for ${topics.map(label).join(', ')}.`} action={<Link href="/">Look around on the map</Link>} />
                : <Suspense fallback={<Skeleton height={300} />}><Chart label={says} height={300} kind={step.value === 'hour' || enough < 3 ? 'bar' : 'line'} series={topics.map((id) => ({ key: id, label: label(id) }))} rows={rows} say={isStars ? short : undefined} /></Suspense>}
          </VStack>
        </Card>
        {first && close && (
          <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
            <VStack gap={2}>
              <Heading level={2}>Close to {label(first)}</Heading>
              <List hasDividers>{close.top.slice(0, 6).map((id) => <ListItem key={id} label={nameOf(graph, id)} description={SITE[graph.nodes[id]?.w ?? '']} href={addressOf(id)} endContent={<Text color="secondary" hasTabularNumbers>{graph.nodes[id]?.p ? `${graph.nodes[id]?.p} people` : `${graph.nodes[id]?.n ?? 0} things`}</Text>} />)}</List>
            </VStack>
            <Changes graph={graph} title={`Rising close to ${label(first)}`} rows={isStars ? (change?.up ?? []).filter((c) => first && c.id.startsWith(`${first.split('-').slice(0, 2).join('-')}-`) && c.id !== first) : close.rising} say={isStars ? short : undefined} none={change ? 'Nothing close to it rose this week.' : 'After a week of counting, this says what rises.'} />
          </Grid>
        )}
        {change && <Grid columns={{ minWidth: 280, max: 2 }} gap={6}><Changes graph={graph} say={isStars ? short : undefined} title="Rising everywhere" rows={change.up} none="Nothing rose this week." /><Changes graph={graph} say={isStars ? short : undefined} title="Falling everywhere" rows={change.down} none="Nothing fell this week." /></Grid>}
      </VStack>
    </Page>
  );
}
