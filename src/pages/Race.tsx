// The race: which kinds of products gain the most stars, week by week, and what people do on our own sites this week.
import { lazy, Suspense, useEffect, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Icon } from '@astryxdesign/core/Icon';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { Slider } from '@astryxdesign/core/Slider';
import { HStack, StackItem, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { ArrowTrendingUpIcon, PlayIcon, StopIcon } from '@heroicons/react/24/outline';
import { Spark } from '../../kit/Chart.tsx';
import { Page } from '../../kit/Page.tsx';
import { Empty, Failed, LoadingRows } from '../../kit/states.tsx';
import { load, useData } from '../data.ts';
import { change, headline, laps, short } from '../rise.ts';
import { addressOf, isThing, waysFrom, type Graph } from '../way.ts';

const Chart = lazy(() => import('../../kit/Chart.tsx'));

function People({ graph, id, title }: { graph: Graph; id: string; title: string }) {
  const rows = waysFrom(graph, id).flatMap((o) => { const n = graph.nodes[o]; return n?.p && !isThing(o) ? [{ o, t: n.t, p: n.p }] : []; }).slice(0, 5);
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <Heading level={2}>{title}</Heading>
        {rows.length
          ? <List hasDividers>{rows.map((r) => <ListItem key={r.o} label={r.t} href={addressOf(r.o)} endContent={<Text color="secondary" hasTabularNumbers>{r.p} people</Text>} />)}</List>
          : <Text color="secondary">Not enough people yet. A topic shows here when 5 different people opened something in it in 7 days. <Link href={addressOf(id)}>See what there is</Link></Text>}
      </VStack>
    </Card>
  );
}

export default function Race() {
  const { graph, stars, error } = useData();
  const isPhone = useMediaQuery('(max-width: 767px)');
  const [chosen, setChosen] = useState<number | null>(null);
  const [focus, setFocus] = useState<string>();
  const [isPlaying, setIsPlaying] = useState(false);
  const all = stars ? laps(stars) : [];
  const last = all.length - 1, at = Math.min(chosen ?? last, last);
  useEffect(() => {
    if (!isPlaying) return;
    const next = setTimeout(() => { if (at >= last) setIsPlaying(false); else setChosen(at + 1); }, 900);
    return () => clearTimeout(next);
  }, [isPlaying, at, last]);

  if (error) return <Page title="The race"><Failed message={error} onRetry={() => void load()} /></Page>;
  if (!graph || !stars) return <Page title="The race"><LoadingRows label="Loading the race" /></Page>;
  const nameOf = (id: string) => graph.nodes[id]?.t ?? id;
  const says = headline(all, at, nameOf), lap = all[at], before = all[at - 1];
  if (!says || !lap) return <Page title="The race"><Empty icon={ArrowTrendingUpIcon} title="The stars are not here yet" message="Ranker works them out a few times a day. The race shows here after the next update." action={<Link href="/">Look around on the map</Link>} /></Page>;

  const order = Object.keys(lap.places).sort((a, b) => (lap.places[a] ?? 0) - (lap.places[b] ?? 0));
  // Colours stay with a kind while the weeks change.
  const fixed = Object.keys(all[last]?.places ?? {}).sort((a, b) => (a < b ? -1 : 1));
  const shown = all.slice(isPhone ? Math.max(0, at - 4) : 0, at + 1);
  return (
    <Page title={says.title} about={says.text}
      actions={all.length > 1 && <Button label={isPlaying ? 'Stop' : 'Play the race'} icon={<Icon icon={isPlaying ? StopIcon : PlayIcon} size="sm" />} onClick={() => { if (!isPlaying) { setFocus(undefined); setChosen(Math.min(1, last)); } setIsPlaying(!isPlaying); }} />}>
      <VStack gap={8}>
        <Card padding={5}>
          <VStack gap={4}>
            <Suspense fallback={<Skeleton height={400} />}>
              <Chart kind="rank" height={isPhone ? 340 : 400} focus={focus} label={`The place of each kind of product, by stars gained in a week. Now first: ${nameOf(order[0] ?? '')}.`}
                series={fixed.map((id) => ({ key: id, label: nameOf(id) }))} rows={shown.map((l) => ({ at: l.at, ...l.places }))} />
            </Suspense>
            {all.length > 2 && <Slider label="Week" min={1} max={last} step={1} value={at} onChange={(v: number) => { setIsPlaying(false); setChosen(v); }} formatValue={(v: number) => all[v]?.at ?? ''} />}
            <Text type="supporting" color="secondary">The highest line gained the most GitHub stars in the 7 days that end on that date. Ranker has counted since {all[0] ? new Date(`${stars.days[0]}T00:00:00Z`).toLocaleDateString('en', { day: 'numeric', month: 'long', timeZone: 'UTC' }) : ''}.</Text>
          </VStack>
        </Card>
        <VStack gap={3}>
          <HStack gap={3} vAlign="center"><StackItem size="fill"><Heading level={2}>The week that ends on {lap.at}</Heading></StackItem>{focus && <Button size="sm" variant="ghost" label="Show all" onClick={() => setFocus(undefined)} />}</HStack>
          <List hasDividers>
            {order.map((id) => (
              <ListItem key={id} label={nameOf(id)} description={before ? `${change(lap.gains[id] ?? 0, before.gains[id] ?? 0)} against the week before` : undefined} isSelected={focus === id} onClick={() => setFocus(focus === id ? undefined : id)}
                endContent={<HStack gap={4} vAlign="center">{!isPhone && <Spark label="Stars gained in each week" values={all.slice(0, at + 1).map((l) => l.gains[id] ?? 0)} color={fixed.indexOf(id)} />}<Text weight="semibold" hasTabularNumbers>+{short(lap.gains[id] ?? 0)}</Text><Link href={addressOf(id)}>Open</Link></HStack>} />
            ))}
          </List>
        </VStack>
        <Grid columns={{ minWidth: 280, max: 2 }} gap={5}><People graph={graph} id="play" title="People play" /><People graph={graph} id="watch" title="People watch" /></Grid>
      </VStack>
    </Page>
  );
}
