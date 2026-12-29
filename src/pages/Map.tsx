// The map: one thing in the middle, what it leads to around it (docs/adr/0003). The panel has the same as a list.
import { useState } from 'react';
import { Banner } from '@astryxdesign/core/Banner';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { ChartBarIcon, ListBulletIcon } from '@heroicons/react/24/outline';
import type { Params } from '../../kit/config.ts';
import { Ask, usePeriod } from '../Ask.tsx';
import { gained, saysOf, short, trackOf } from '../rise.ts';
import { fileOf } from '../seek.ts';
import { Topic } from './Topic.tsx';
import { Map as Picture, type MapPoint } from '../../kit/Map.tsx';
import { Page } from '../../kit/Page.tsx';
import { go } from '../../kit/router.ts';
import { Failed, LoadingRows, Missing } from '../../kit/states.tsx';
import { load, useData, useLines } from '../data.ts';
import { addressOf, depthOf, isThing, labelNear, spread, stepTo, waysFrom, type Graph } from '../way.ts';

const GROUP: Record<string, number | undefined> = { watch: 0, play: 1, build: 2, both: 3 };
const NAMES = [['play', 'Games'], ['watch', 'Films'], ['build', 'Tools'], ['learn', 'Courses'], ['both', 'Subjects'], ['topic', 'Topics']] as const;
const OPEN: Record<string, string> = { play: 'Play it', watch: 'Watch it', learn: 'Start it' };
const LISTED = 40;
// The three sites that only say a topic. There is no number for a whole one.
const ROOTS = new Set(['search', 'read', 'go']);

// The way through the map in this tab, kept while screens change.
let way = ['home'];

const pages = (n: number, room: number) => Math.max(1, Math.ceil(n / room));

function pointsOf(graph: Graph, id: string, before: string | undefined, room: number, page: number) {
  const { nodes } = graph;
  const point = (o: string): MapPoint => ({ id: o, label: labelNear(nodes, o, id), count: nodes[o]?.n, group: GROUP[nodes[o]?.w ?? ''] });
  const all = waysFrom(graph, id).filter((o) => o !== before);
  const isAll = all.length <= room - (before ? 1 : 0);
  const size = isAll ? all.length || 1 : room - (before ? 2 : 1);
  const now = page % pages(all.length, size);
  const isDeep = (o: string) => !isThing(o);
  const part = all.slice(now * size, (now + 1) * size);
  const shown = id === 'home' ? part : spread(part, isDeep);
  const taken = new Set([id, ...shown, ...(before ? [before] : [])]);
  const deep = shown.filter(isDeep).length;
  const each = Math.min(4, Math.floor(18 / Math.max(1, deep)));
  const around: MapPoint[] = shown.map((o) => {
    if (!isDeep(o)) return point(o);
    const next = waysFrom(graph, o).filter((x) => !taken.has(x) && depthOf(x) >= depthOf(o)).filter((x, i) => !isThing(x) || i < 2).slice(0, each);
    next.forEach((x) => taken.add(x));
    return { ...point(o), next: next.map((x) => ({ ...point(x), label: nodes[x]?.t ?? x })) };
  });
  if (before) around.unshift({ ...point(before), isBack: true });
  const rest = all.length - (now + 1) * size;
  if (!isAll) around.push({ id: '+', label: rest > 0 ? `${rest} more` : 'From the start' });
  return { around, all };
}

function People({ people, countedAt, isThingHere, isTopic }: { people?: number; countedAt?: string; isThingHere: boolean; isTopic: boolean }) {
  const date = countedAt ? new Date(countedAt).toLocaleDateString('en', { day: 'numeric', month: 'long' }) : '';
  if (isTopic) return <Banner status="info" title={people ? `${people} people on one day` : 'Not enough people yet'} description={people ? `The busiest day of the last 7. ${date ? `Counted on ${date}.` : ''}` : 'A number shows here when 5 different people met this topic on one day.'} />;
  if (people) return <Banner status="info" title={`${people} people in 7 days`} description={`${date ? `Counted on ${date}. ` : ''}${isThingHere ? '' : 'Somebody who opened two things in here can count twice.'}`} />;
  return <Banner status="info" title="Not enough people yet" description="A number shows here when 5 different people opened it in 7 days." />;
}

export default function MapScreen({ params }: { params: Params }) {
  const id = params.id ?? 'home';
  const { graph, countedAt, stars, error } = useData();
  const isPhone = useMediaQuery('(max-width: 767px)');
  const isWide = useMediaQuery('(min-width: 1025px)');
  const [isOpen, setIsOpen] = useState<boolean | null>(null);
  const [turn, setTurn] = useState({ id, page: 0 });
  const [period] = usePeriod();
  const file = graph && stars && fileOf(graph, stars, id);
  const { files, isLoading } = useLines(id === 'build' ? stars?.files ?? [] : [file]);
  const isShown = isOpen ?? isWide;

  if (error) return <Page title="The map"><Failed message={error} onRetry={() => void load()} /></Page>;
  if (!graph) return <Page title="The map"><LoadingRows label="Loading the map" /></Page>;
  const here = graph.nodes[id];
  if (!here) return <Missing />;

  if (way.at(-1) !== id) way = stepTo(way, id);
  const before = way.at(-2);
  const page = turn.id === id ? turn.page : 0;
  const { around, all } = pointsOf(graph, id, before, isPhone ? 7 : 11, page);
  const thing = isThing(id);
  const says = stars ? saysOf(stars, period) : '';
  // The kinds that gain most, for the first page.
  const top = id === 'home' && stars ? Object.entries(stars.kinds).filter(([k]) => k.split('-').length > 2 && graph.nodes[k]).map(([k, g]) => ({ k, gain: gained(trackOf(g), period) })).sort((a, b) => b.gain - a.gain).slice(0, 8) : [];
  const kind = here.w === 'play' ? 'games' : here.w === 'watch' ? 'films and videos' : here.w === 'learn' ? 'courses' : 'things';
  const about = id === 'home' ? 'Search for something, or pick a point and keep going.' : here.d ?? `${here.n ?? 0} ${here.n === 1 ? kind.replace(/s$/, '').replace('films and video', 'film') : kind} in here.`;
  const pick = (to: string) => { if (to === '+') setTurn({ id, page: page + 1 }); else go(addressOf(to)); };

  const picture = <Picture label={`What ${here.t} leads to`} mid={{ id, label: here.t, group: GROUP[here.w] }} around={around} onPick={pick} />;
  const trail = way.length > 1 ? way.slice(0, -1).slice(isPhone ? -2 : -4).map((o) => ({ label: graph.nodes[o]?.t ?? o, to: addressOf(o) })) : undefined;
  const open = here.a && <Button variant="primary" label={thing ? OPEN[here.w] ?? 'Open it' : `Open ${new URL(here.a).hostname}`} href={here.a} target="_blank" rel="noopener" />;

  if (stars?.days.length && (file || id === 'build')) {
    return (
      <Page title={here.t} about={about} trail={trail} bar={<Ask graph={graph} hasTime />} actions={<>{(!thing || here.g !== undefined) && <Button label="Compare" icon={<Icon icon={ChartBarIcon} size="sm" />} href={`/time?of=stars&topics=${id === 'build' ? '' : id}`} />}{open}</>}>
        {isLoading ? <LoadingRows label="Loading the numbers" /> : <Topic graph={graph} stars={stars} files={files} id={id} period={period} picture={picture} />}
      </Page>
    );
  }
  return (
    <Page title={id === 'home' ? 'What are people into?' : here.t} about={about} isFilled
      trail={trail} bar={<Ask graph={graph} hasTime={top.length > 0} hasAutoFocus={id === 'home'} />}
      actions={<>
        {!isShown && <Button label="Show as a list" icon={<Icon icon={ListBulletIcon} size="sm" />} onClick={() => setIsOpen(true)} />}
        {!thing && !ROOTS.has(id) && here.w !== 'build' && <Button label="Compare" icon={<Icon icon={ChartBarIcon} size="sm" />} href={id === 'home' ? '/time' : `/time?of=people&topics=${id}`} />}
        {open}
      </>}
      panel={{
        title: 'From here', isOpen: isShown, onClose: () => setIsOpen(false),
        children: (
          <VStack gap={5}>
            {!ROOTS.has(id) && !/^(build-(voto|websites)|voto-)/.test(id) && !(thing && !/^(game|versus|course|path)-/.test(id)) && id !== 'home' && <People people={here.p} countedAt={countedAt} isThingHere={thing} isTopic={here.w === 'topic'} />}
            {top.length > 0 && <VStack gap={2}><Heading level={3}>Gained the most stars {says}</Heading><List density="compact" hasDividers>{top.map(({ k, gain }) => <ListItem key={k} label={graph.nodes[k]?.t ?? k} href={addressOf(k)} endContent={<Text type="supporting" weight="semibold" hasTabularNumbers>+{short(gain)}</Text>} />)}</List><Link href="/now">All that is trending</Link></VStack>}
            {id === 'home' && <Text color="secondary">The numbers on the map count things. People have their own number, and it shows only from 5 people on. <Link href="/how">How we count</Link></Text>}
            {NAMES.map(([world, name]) => {
              const list = all.concat(before ? [before] : []).filter((o) => graph.nodes[o]?.w === world);
              return list.length > 0 && (
                <VStack key={world} gap={2}>
                  <Heading level={3}>{name}</Heading>
                  <List density="compact" hasDividers>
                    {list.slice(0, LISTED).map((o) => <ListItem key={o} label={graph.nodes[o]?.t ?? o} href={addressOf(o)} endContent={graph.nodes[o]?.w === 'topic' && graph.nodes[o]?.p ? <Text type="supporting" weight="semibold" hasTabularNumbers>{graph.nodes[o]?.p} people</Text> : graph.nodes[o]?.n || graph.nodes[o]?.g ? <Text type="supporting" color="secondary" hasTabularNumbers>{graph.nodes[o]?.n ?? `${short(graph.nodes[o]?.g ?? 0)} stars`}</Text> : undefined} />)}
                  </List>
                  {list.length > LISTED && <Text type="supporting" color="secondary">{list.length - LISTED} more on the map</Text>}
                </VStack>
              );
            })}
          </VStack>
        ),
      }}>
      {picture}
    </Page>
  );
}
