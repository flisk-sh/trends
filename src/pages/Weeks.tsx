// What rises and falls: the labels that enough people opened, over the days we have.
import { lazy, Suspense } from 'react';
import { Grid } from '@astryxdesign/core/Grid';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { ChartBarIcon } from '@heroicons/react/24/outline';
import { Page } from '../../kit/Page.tsx';
import { Empty, Failed, LoadingRows } from '../../kit/states.tsx';
import { load, useData } from '../data.ts';
import { addressOf, changes, type Change } from '../way.ts';

const Chart = lazy(() => import('../../kit/Chart.tsx'));
const number = (n: number) => (n ? String(n) : 'under 5');

export default function Weeks() {
  const { graph, weeks = [], error } = useData();
  const about = 'People in 7 days, from 5 people on, for each day that we have.';
  if (error) return <Page title="Rising and falling"><Failed message={error} onRetry={() => void load()} /></Page>;
  if (!graph) return <Page title="Rising and falling" about={about}><LoadingRows label="Loading the days" /></Page>;
  const last = weeks.at(-1);
  const top = Object.entries(last?.people ?? {}).filter(([id]) => graph.nodes[id]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([id]) => ({ key: id, label: graph.nodes[id]?.t ?? id }));
  const change = changes(weeks);
  const list = (title: string, rows: Change[], none: string) => (
    <VStack gap={2}>
      <Heading level={2}>{title}</Heading>
      {rows.length ? <List hasDividers>{rows.filter((c) => graph.nodes[c.id]).slice(0, 8).map((c) => <ListItem key={c.id} label={graph.nodes[c.id]?.t ?? c.id} href={addressOf(c.id)} endContent={<Text color="secondary" hasTabularNumbers>{number(c.before)} to {number(c.now)}</Text>} />)}</List> : <Text color="secondary">{none}</Text>}
    </VStack>
  );
  return (
    <Page title="Rising and falling" about={about} width="mixed">
      {top.length === 0
        ? <Empty icon={ChartBarIcon} title="Not enough people yet" message="A topic shows here when 5 different people opened something in it in 7 days. Until then, the map shows everything there is." action={<Link href="/">Open the map</Link>} />
        : (
          <VStack gap={8}>
            {weeks.length > 1 && <Suspense fallback={<Skeleton height={260} />}><Chart label="People in 7 days, for the four largest topics" series={top} rows={weeks.map((w) => ({ at: w.day.slice(5), ...Object.fromEntries(top.flatMap(({ key }) => (w.people[key] ? [[key, w.people[key]]] : []))) }))} /></Suspense>}
            {change
              ? <Grid columns={{ minWidth: 280, max: 2 }} gap={6}>{list('Rising', change.up, 'Nothing rose this week.')}{list('Falling', change.down, 'Nothing fell this week.')}</Grid>
              : <VStack gap={2}><Heading level={2}>The largest now</Heading><List hasDividers>{top.map(({ key, label }) => <ListItem key={key} label={label} href={addressOf(key)} endContent={<Text color="secondary" hasTabularNumbers>{last?.people[key]}</Text>} />)}</List><Text color="secondary">After a week of counting, this page says what rises and what falls.</Text></VStack>}
          </VStack>
        )}
    </Page>
  );
}
