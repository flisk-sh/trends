// What is counted, what never is, and which sites give numbers.
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Page } from '../../kit/Page.tsx';
import { useData } from '../data.ts';

const RULES = [
  ['Never what you type', 'Searches are not kept and not counted, not even common ones.'],
  ['From 5 people on', 'Different people, not clicks. Below that there is no number.'],
  ['Not if you say no', 'When your browser sends Do Not Track or Global Privacy Control, you are in no number here.'],
  ['Nothing about you', 'No name, no place, no device and no list of visits. We never show how many people opened one film.'],
  ['Some things stay out', 'Films about health, politics, religion, war or crime, and games for adults.'],
  ['Without robots', 'Visits that we know come from scrapers are left out.'],
] as const;

const SITES = [
  ['Games', 'play', 'Every game has a kind and a subject.'],
  ['Videos', 'watch', 'The films that we picked are counted. Others are on the map without a number.'],
  ['Ranker', 'build', 'Its tools are on the map. People are not counted yet.'],
  ['Library', '', 'Not counted yet.'],
  ['Maps', '', 'Not counted yet.'],
  ['Search', '', 'Not counted yet.'],
] as const;

export default function How() {
  const { graph } = useData();
  return (
    <Page title="How we count" about="What this site knows, and what it does not want to know." width="text">
      <VStack gap={8}>
        <List hasDividers>{RULES.map(([label, text]) => <ListItem key={label} label={label} description={text} />)}</List>
        <VStack gap={3}>
          <Heading level={2}>The six sites</Heading>
          <List hasDividers>
            {SITES.map(([name, id, text]) => {
              const node = graph?.nodes[id];
              const state = id === 'play' || id === 'watch' ? (node?.p ? 'Counting' : 'Not enough people yet') : id ? 'On the map' : 'Not yet';
              return <ListItem key={name} label={name} description={text} endContent={<HStack gap={2} vAlign="center"><StatusDot variant={node?.p ? 'success' : id ? 'accent' : 'neutral'} label={state} /><Text type="supporting" color="secondary">{state}</Text></HStack>} />;
            })}
          </List>
        </VStack>
        <Text color="secondary">Everything is made again every three hours{graph ? `, last on ${new Date(graph.made).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' })}` : ''}. The files are open: <Link href="/data/map.json" target="_blank">the map</Link> and <Link href="/data/history.json" target="_blank">the days</Link>. The decisions are <Link href="https://github.com/flisk-sh/trends/tree/main/docs/adr">on GitHub</Link>.</Text>
      </VStack>
    </Page>
  );
}
