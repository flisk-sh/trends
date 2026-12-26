// Trending now: products and kinds by the stars they gain, and our own topics by people.
import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { Link } from '@astryxdesign/core/Link';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Table, pixel, proportional } from '@astryxdesign/core/Table';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { useMediaQuery } from '@astryxdesign/core/hooks';
import { ArrowDownTrayIcon, ArrowTrendingUpIcon } from '@heroicons/react/24/outline';
import { Spark } from '../../kit/Chart.tsx';
import { Page } from '../../kit/Page.tsx';
import { Empty, Failed, LoadingRows } from '../../kit/states.tsx';
import { load, useData } from '../data.ts';
import { change, kindsOf, PERIODS, short, type Period } from '../rise.ts';
import { addressOf } from '../way.ts';

const WHEN: { value: Period; label: string; says: string }[] = [{ value: 'day', label: 'Today', says: 'in one day' }, { value: 'week', label: '7 days', says: 'in 7 days' }, { value: 'month', label: '30 days', says: 'in 30 days' }];
const ALL = 'all';

export default function Now() {
  const { graph, stars, error } = useData();
  const [tab, setTab] = useState('products');
  const [period, setPeriod] = useState<Period>('week');
  const [kind, setKind] = useState(ALL);
  const isPhone = useMediaQuery('(max-width: 767px)');
  const title = 'Trending now', about = 'What gains the most GitHub stars. From Ranker, which looks at 2,500 products a few times a day.';
  if (error) return <Page title={title}><Failed message={error} onRetry={() => void load()} /></Page>;
  if (!graph || !stars) return <Page title={title} about={about}><LoadingRows label="Loading what is trending" /></Page>;

  const nameOf = (id?: string) => (id && graph.nodes[id]?.t) || '';
  const wide = (id: string) => id.split('-').slice(0, 2).join('-');
  const wides = kindsOf(stars, 'month', true).map((k) => ({ value: k.id, label: nameOf(k.id) }));
  const says = WHEN.find((w) => w.value === period)?.says ?? '';
  const products = stars.products.filter((p) => p[period] > 0 && (kind === ALL || (p.kind && wide(p.kind) === kind))).sort((a, b) => b[period] - a[period]).slice(0, 50).map((p, i) => ({ ...p, place: i + 1 }));
  const kinds = kindsOf(stars, period, false).filter((k) => kind === ALL || wide(k.id) === kind).map((k, i) => ({ ...k, place: i + 1 }));
  const numbers = { align: 'end' as const };

  return (
    <Page title={title} about={about}
      actions={<Button label="Download" icon={<Icon icon={ArrowDownTrayIcon} size="sm" />} href={`/data/${tab}-${period}.csv`} />}
      bar={(
        <VStack gap={4}>
          <TabList value={tab} onChange={setTab}><Tab value="products" label="Products" /><Tab value="kinds" label="Kinds" /></TabList>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <SegmentedControl label="How long" value={period} onChange={(p) => setPeriod(p as Period)}>{WHEN.map((w) => <SegmentedControlItem key={w.value} value={w.value} label={w.label} />)}</SegmentedControl>
            <Selector label="Kind" isLabelHidden value={kind} onChange={(k) => setKind(k ?? ALL)} options={[{ value: ALL, label: 'All kinds' }, ...wides]} />
          </HStack>
        </VStack>
      )}>
      {stars.days.length === 0
        ? <Empty icon={ArrowTrendingUpIcon} title="The stars are not here yet" message="Ranker works them out a few times a day. They show here after the next update." action={<Link href="/">Look around on the map</Link>} />
        : tab === 'products'
          ? (
            <Table data={products} idKey="at" hasHover columns={[
              { key: 'place', header: '#', width: pixel(64), ...numbers },
              { key: 'name', header: 'Product', width: proportional(2, { minWidth: 150 }), renderCell: (p) => <Link href={p.id ? addressOf(p.id) : p.at}>{p.name}</Link> },
              ...(isPhone ? [] : [{ key: 'kind', header: 'Kind', width: proportional(2, { minWidth: 160 }), renderCell: (p: (typeof products)[number]) => (p.kind ? <Link href={addressOf(p.kind)} color="secondary">{nameOf(p.kind)}</Link> : <Text color="secondary">Not known</Text>) }]),
              { key: period, header: `Gained ${says}`, width: pixel(isPhone ? 110 : 150), ...numbers, renderCell: (p) => <Text weight="semibold" hasTabularNumbers>+{short(p[period])}</Text> },
              ...(isPhone ? [] : [
                { key: 'stars', header: 'Stars', width: pixel(100), ...numbers, renderCell: (p: (typeof products)[number]) => <Text color="secondary" hasTabularNumbers>{short(p.stars)}</Text> },
                { key: 'line', header: 'Last 30 days', width: pixel(150), renderCell: (p: (typeof products)[number]) => <Spark label={`From ${short(p.line[0] ?? 0)} to ${short(p.stars)} stars`} values={p.line} color={2} /> },
              ]),
            ]} />
          )
          : (
            <Table data={kinds} idKey="id" hasHover columns={[
              { key: 'place', header: '#', width: pixel(64), ...numbers },
              { key: 'id', header: 'Kind', width: proportional(2, { minWidth: 150 }), renderCell: (k) => <Link href={addressOf(k.id)}>{nameOf(k.id)}</Link> },
              ...(isPhone ? [] : [{ key: 'group', header: 'Group', width: proportional(2, { minWidth: 160 }), renderCell: (k: (typeof kinds)[number]) => <Text color="secondary">{nameOf(wide(k.id))}</Text> }]),
              { key: 'gain', header: `Gained ${says}`, width: pixel(isPhone ? 110 : 150), ...numbers, renderCell: (k) => <Text weight="semibold" hasTabularNumbers>+{short(k.gain)}</Text> },
              { key: 'before', header: 'Change', width: pixel(100), ...numbers, renderCell: (k) => <Text color="secondary" hasTabularNumbers>{change(k.gain, k.before)}</Text> },
              ...(isPhone ? [] : [{ key: 'line', header: 'Each of 30 days', width: pixel(150), renderCell: (k: (typeof kinds)[number]) => <Spark label={`Stars gained each day, ${PERIODS.month} days`} values={k.line} color={2} /> }]),
            ]} />
          )}
    </Page>
  );
}
