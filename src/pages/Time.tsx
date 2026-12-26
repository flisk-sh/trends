// Compare up to four topics or products over the same time, and see what is close to the first. The choice is in the address.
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
import { ChartBarIcon } from '@heroicons/react/24/outline';
import { Page } from '../../kit/Page.tsx';
import { go, useRoute } from '../../kit/router.ts';
import { Empty, Failed, LoadingRows } from '../../kit/states.tsx';
import { NO_STARS } from '../../scripts/stars.ts';
import { Found, found, usePeriod, When } from '../Ask.tsx';
import { load, useData, useLines } from '../data.ts';
import { eachOf, gained, rowsOf, saysOf, short, starChanges, type Period } from '../rise.ts';
import { fileOf, trackFor } from '../seek.ts';
import { addressOf, changes, isThing, linesOf, madeAt, related, type Change, type Graph, type Step } from '../way.ts';

const Chart = lazy(() => import('../../kit/Chart.tsx'));
const MOST = 4;
/** People by period: every hour of a day, every day of a week or a month, and each day that we kept, at most 90. */
const PEOPLE: Record<Period, { step: Step; rows: number; says: string }> = {
  day: { step: 'hour', rows: 24, says: 'People in each hour of the last 24, in UTC' }, week: { step: 'day', rows: 7, says: 'People on each of the last 7 days' },
  month: { step: 'day', rows: 30, says: 'People on each of the last 30 days' }, year: { step: 'week', rows: 90, says: 'People in the 7 days before each day' },
};
const SITE: Record<string, string> = { play: 'Games', watch: 'Films', build: 'Tools', learn: 'Courses', both: 'Subject' };
const nameOf = (graph: Graph, id: string) => graph.nodes[id]?.t ?? id;
const NONE: string[] = [];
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
  const [period] = usePeriod();
  const isPhone = useMediaQuery('(max-width: 767px)');
  const asked = (query.get('topics') || (isStars ? 'build-agents,build-models,build-apps,build-code' : 'play,watch')).split(',');
  const wanted = graph ? [...new Set(asked)].filter((id) => graph.nodes[id]).slice(0, MOST) : NONE;
  const { files, isLoading } = useLines(isStars && graph ? wanted.map((id) => fileOf(graph, stars, id)) : NONE);
  // Only what has numbers can be compared: with stars the kinds and the products, with people the topics.
  const source = useMemo(() => ({ bootstrap: () => [], search: (words: string) => (graph ? found(graph, words, (id) => (isStars ? Boolean(stars.kinds[id] ?? graph.nodes[id]?.g) : !isThing(id))) : []) }), [graph, isStars, stars]);
  const title = 'Compare', about = 'Type a topic or a product to add its line. Up to four.';
  if (error) return <Page title={title}><Failed message={error} onRetry={() => void load()} /></Page>;
  if (!graph) return <Page title={title} about={about}><LoadingRows label="Loading the numbers" /></Page>;

  const tracks = Object.fromEntries(isStars ? wanted.flatMap((id) => { const t = trackFor(stars, files, id); return t ? [[id, t]] : []; }) : []);
  const topics = isStars && !isLoading ? wanted.filter((id) => tracks[id]) : wanted;
  const show = (next: string[]) => go(`/time?of=${isStars ? 'stars' : 'people'}&topics=${next.join(',')}&by=${period}`, { replace: true });
  const says = isStars ? eachOf(period) : PEOPLE[period].says, isHours = !isStars && period === 'day';
  const rows = isStars ? rowsOf(tracks, period, Object.values(files)[0]?.day ?? stars.days.at(-1) ?? '') : linesOf(PEOPLE[period].step, topics, series, weeks, graph.made).slice(-PEOPLE[period].rows);
  const enough = rows.filter((r) => Object.keys(r).length > 1).length;
  // Without a topic to look at, a name can be in two sites: "Food (Films)".
  const label = (id: string) => (topics.some((o) => o !== id && nameOf(graph, o) === nameOf(graph, id)) ? `${nameOf(graph, id)} (${SITE[graph.nodes[id]?.w ?? '']})` : nameOf(graph, id));
  const change = isStars ? starChanges(stars) : changes(weeks);
  const first = topics[0];
  const close = first ? related(graph, first, weeks) : null;

  return (
    <Page title={title} about={about} width="mixed" bar={(
      <HStack gap={4} vAlign="center" wrap="wrap">
        <Tokenizer label="Topics" isLabelHidden placeholder={topics.length < MOST ? 'Add a topic or a product' : ''} maxEntries={MOST} searchSource={source} width={isPhone ? '100%' : 520}
          value={topics.map((id) => ({ id, label: label(id), auxiliaryData: SITE[graph.nodes[id]?.w ?? ''] ?? '' }))} onChange={(items) => show(items.map((i) => i.id))}
          renderItem={(item) => <Found item={item} />} />
        <SegmentedControl label="What to count" value={isStars ? 'stars' : 'people'} onChange={(of) => go(`/time?of=${of}&by=${period}`, { replace: true })}><SegmentedControlItem value="people" label="People" /><SegmentedControlItem value="stars" label="GitHub stars" /></SegmentedControl>
        <When />
      </HStack>
    )}>
      <VStack gap={8}>
        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={1}><Heading level={2}>{says}</Heading><Text type="supporting" color="secondary">{isStars ? `Products that Ranker looks at, until ${stars.days.at(-1)}. Stars are not visits to Flisk.` : `A gap means fewer than 5 people. Hours and days with too few are never shown. Counted until ${madeAt(graph.made)}.`}</Text></VStack>
            {isStars && topics.length > 0 && <HStack gap={6} wrap="wrap">{topics.map((id) => { const t = tracks[id]; return t && <VStack key={id} gap={0}><Heading level={3}>+{short(gained(t, period))}</Heading><Text type="supporting" color="secondary">{label(id)}, {saysOf(stars, period)}</Text></VStack>; })}</HStack>}
            {isLoading && isStars ? <Skeleton height={300} /> : topics.length === 0
              ? <Empty icon={ChartBarIcon} title="Choose a topic" message="Type a word above, such as MCP, Skills or Puzzle." />
              : enough === 0
                ? <Empty icon={ChartBarIcon} title="Not enough people yet" message={`No ${isHours ? 'hour' : 'day'} had 5 different people for ${topics.map(label).join(', ')}.`} action={<Link href="/">Look around on the map</Link>} />
                : <Suspense fallback={<Skeleton height={300} />}><Chart label={says} height={300} kind={isHours || enough < 3 ? 'bar' : 'line'} series={topics.map((id) => ({ key: id, label: label(id) }))} rows={rows} say={isStars ? short : undefined} /></Suspense>}
          </VStack>
        </Card>
        {first && close && (
          <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>
            <VStack gap={2}>
              <Heading level={2}>Close to {label(first)}</Heading>
              <List hasDividers>{close.top.slice(0, 6).map((id) => <ListItem key={id} label={nameOf(graph, id)} description={SITE[graph.nodes[id]?.w ?? '']} href={addressOf(id)} endContent={<Text color="secondary" hasTabularNumbers>{graph.nodes[id]?.p ? `${graph.nodes[id]?.p} people` : `${graph.nodes[id]?.n ?? 0} things`}</Text>} />)}</List>
            </VStack>
            <Changes graph={graph} title={`Rising close to ${label(first)}`} rows={isStars ? (change?.up ?? []).filter((c) => first && c.id.startsWith(`${fileOf(graph, stars, first)}-`) && c.id !== first) : close.rising} say={isStars ? short : undefined} none={change ? 'Nothing close to it rose this week.' : 'After a week of counting, this says what rises.'} />
          </Grid>
        )}
        {change && <Grid columns={{ minWidth: 280, max: 2 }} gap={6}><Changes graph={graph} say={isStars ? short : undefined} title="Rising everywhere" rows={change.up} none="Nothing rose this week." /><Changes graph={graph} say={isStars ? short : undefined} title="Falling everywhere" rows={change.down} none="Nothing fell this week." /></Grid>}
      </VStack>
    </Page>
  );
}
