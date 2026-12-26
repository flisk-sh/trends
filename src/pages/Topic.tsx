// One topic or product with numbers: its chart, everything in it, and where it is on the map.
import { lazy, Suspense, useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Card } from '@astryxdesign/core/Card';
import { Grid } from '@astryxdesign/core/Grid';
import { Link } from '@astryxdesign/core/Link';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Table, pixel, proportional } from '@astryxdesign/core/Table';
import { Heading, Text } from '@astryxdesign/core/Text';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import type { ReactNode } from 'react';
import { Spark } from '../../kit/Chart.tsx';
import type { LinesFile, StarsFile, Track } from '../../scripts/stars.ts';
import { change, eachOf, gained, gainedBefore, rowsOf, saysOf, short, yearFrom, type Period } from '../rise.ts';
import { isWide, trackFor } from '../seek.ts';
import { addressOf, isThing, waysFrom, type Graph } from '../way.ts';

const Chart = lazy(() => import('../../kit/Chart.tsx'));
const SHOWN = 15;

interface Row extends Record<string, unknown> { id: string; name: string; gain: number; stars?: number; line: number[]; isKnown: boolean }
const rowsFor = (graph: Graph, ids: string[], trackOfId: (id: string) => Track | undefined, period: Period): Row[] => ids.map((id) => {
  const t = trackOfId(id);
  return { id, name: graph.nodes[id]?.t ?? id, gain: t ? gained(t, period) : 0, stars: t?.s ?? graph.nodes[id]?.g, line: t?.d ?? [], isKnown: Boolean(t) };
}).sort((a, b) => Number(b.isKnown) - Number(a.isKnown) || b.gain - a.gain || (b.stars ?? 0) - (a.stars ?? 0) || (a.name < b.name ? -1 : 1));

function Things({ title, rows, says, isPhone, hasStars }: { title: string; rows: Row[]; says: string; isPhone: boolean; hasStars: boolean }) {
  const [shown, setShown] = useState(SHOWN);
  if (!rows.length) return null;
  const numbers = { align: 'end' as const };
  return (
    <VStack gap={3}>
      <Heading level={2}>{title}</Heading>
      <Table data={rows.slice(0, shown)} idKey="id" hasHover columns={[
        { key: 'name', header: 'Name', width: proportional(2, { minWidth: 130 }), renderCell: (r) => <Link href={addressOf(r.id)}>{r.name}</Link> },
        { key: 'gain', header: `Gained ${says}`, width: pixel(isPhone ? 130 : 150), ...numbers, renderCell: (r) => (r.isKnown ? <Text weight="semibold" hasTabularNumbers>+{short(r.gain)}</Text> : <Text color="secondary">Not counted</Text>) },
        ...(hasStars && !isPhone ? [{ key: 'stars', header: 'Stars', width: pixel(80), ...numbers, renderCell: (r: Row) => <Text color="secondary" hasTabularNumbers>{r.stars === undefined ? '' : short(r.stars)}</Text> }] : []),
        ...(isPhone ? [] : [{ key: 'line', header: 'Each of 30 days', width: pixel(140), renderCell: (r: Row) => (r.line.length > 1 ? <Spark label={`Stars gained on each day, now ${r.line.at(-1) ?? 0}`} values={r.line} color={2} /> : null) }]),
      ]} />
      {rows.length > shown && <HStack><Button label={`Show more, ${rows.length - shown} left`} onClick={() => setShown(shown + 50)} /></HStack>}
    </VStack>
  );
}

export function Topic({ graph, stars, files, id, period, picture }: { graph: Graph; stars: StarsFile; files: Record<string, LinesFile>; id: string; period: Period; picture: ReactNode }) {
  const isPhone = useMediaQuery('(max-width: 767px)');
  const track = trackFor(stars, files, id), says = saysOf(stars, period);
  const last = Object.values(files)[0]?.day ?? stars.days.at(-1) ?? '';
  const of = (o: string) => trackFor(stars, files, o);
  const near = graph.near.get(id) ?? [];
  const parts = isThing(id) ? [] : id === 'build' ? Object.keys(stars.kinds).filter(isWide) : isWide(id) ? near.filter((o) => o.startsWith(`${id}-`) && of(o)) : [];
  // A product shows the others of its kind. A wide kind shows the products of all its parts.
  const home = isThing(id) ? near.find((o) => o.startsWith('build-') && Object.keys(files).some((f) => o === f || o.startsWith(`${f}-`))) : undefined;
  const things = id === 'build' ? Object.values(files).flatMap((f) => Object.keys(f.products)) : isThing(id) ? waysFrom({ ...graph, near: new Map([[home ?? '', graph.near.get(home ?? '') ?? []]]) }, home ?? '').filter((o) => isThing(o) && o !== id)
    : isWide(id) && parts.length ? Object.keys(files[id]?.products ?? {}).filter((o) => graph.nodes[o]) : near.filter(isThing);
  const name = graph.nodes[id]?.t ?? id;
  const now = track ? gained(track, period) : 0, before = track && gainedBefore(track, period);
  const rows = track ? rowsOf({ [id]: track }, period, last) : [];
  const people = graph.nodes[id]?.p;
  return (
    <VStack gap={8}>
      {track && (
        <Card padding={5}>
          <VStack gap={4}>
            <VStack gap={1}>
              <Heading level={2}>+{short(now)} GitHub stars {says}</Heading>
              <Text color="secondary">{[track.s !== undefined && `${short(track.s)} stars in all`, before !== undefined && before > 0 && `${change(now, before)} against the ${period === 'day' ? 'day' : 'week'} before`, people && `${people} people on Flisk in 7 days`].filter(Boolean).join('. ')}</Text>
            </VStack>
            {rows.length > 1
              ? <Suspense fallback={<Skeleton height={260} />}><Chart label={`${name}: ${eachOf(period)}`} height={260} kind={rows.length < 3 ? 'bar' : 'line'} series={[{ key: id, label: name }]} rows={rows} say={short} /></Suspense>
              : <Text color="secondary">We have known it for less than two days, so there is no line yet.</Text>}
            <Text type="supporting" color="secondary">{eachOf(period)}, until {last}.{period === 'year' && stars.days.length < 360 ? ` We have counted since ${yearFrom(stars)}, so this is not a full year yet.` : ''}{period === 'day' ? ' Stars come once a day, so there are no hours. Today is not over.' : ''}</Text>
          </VStack>
        </Card>
      )}
      <Grid columns={{ minWidth: isPhone ? 280 : 420, max: 2 }} gap={6}>
        <VStack gap={8}>
          <Things title={`Kinds of ${id === 'build' ? 'products' : name}`} rows={rowsFor(graph, parts, of, period)} says={says} isPhone={isPhone} hasStars={false} />
          <Things key={id} title={isThing(id) ? `More in ${graph.nodes[home ?? '']?.t ?? 'this kind'}` : parts.length ? 'All products' : `All ${things.length} in ${name}`} rows={rowsFor(graph, things, of, period)} says={says} isPhone={isPhone} hasStars />
        </VStack>
        <VStack gap={3}><Heading level={2}>Around it on the map</Heading><Card padding={0} height={isPhone ? 440 : 560}>{picture}</Card></VStack>
      </Grid>
    </VStack>
  );
}
