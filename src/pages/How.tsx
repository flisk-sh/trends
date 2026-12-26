// What is counted, what never is, and which sites give numbers.
import { Link } from '@astryxdesign/core/Link';
import { List, ListItem } from '@astryxdesign/core/List';
import { StatusDot } from '@astryxdesign/core/StatusDot';
import { HStack, VStack } from '@astryxdesign/core/Stack';
import { Heading, Text } from '@astryxdesign/core/Text';
import { Page } from '../../kit/Page.tsx';
import { useData } from '../data.ts';
import { madeAt } from '../way.ts';

const RULES = [
  ['Never what you type', 'Search turns your search into one general word from a list, such as Food, or into nothing. Only that word leaves the page. Maps does it with the kind of a place, and Library with the kind of an article.'],
  ['From 5 people on', 'Different people, not clicks. Below that there is no number. For Search, Maps and Library they have to come on one day.'],
  ['Not if you say no', 'When your browser sends Do Not Track or Global Privacy Control, you are in no number here.'],
  ['Nothing about you', 'No name, no place, no device and no list of visits. We never show how many people opened one film, or one product of somebody else.'],
  ['Some things stay out', 'Films about health, politics, religion, war or crime, and games for adults.'],
  ['Stars are not people', 'Charts of tools show GitHub stars, which everybody can see on GitHub. They come once a day, since November 16, 2026, and are never added to people.'],
  ['Without robots', 'Visits that we know come from scrapers are left out.'],
] as const;

const SITES = [
  ['Games', 'play', 'Every game has a kind and a subject.'],
  ['Videos', 'watch', 'The films that we picked are counted. Others are on the map without a number.'],
  ['Ranker', 'build', 'All its products are on the map, with their GitHub stars. People are counted by kind, never by product: a product can belong to one person.'],
  ['Flisk Tools', 'build', 'Tools and agent skills, counted by category.'],
  ['Command Comparer', 'build', 'Its comparisons, and the tools in them.'],
  ['Flisk Learn', 'learn', 'Courses and paths.'],
  ['Websites', '-', 'On the map without a number. All of them are on one page, so we cannot tell what people looked at.'],
  ['Voto', '-', 'Its products are on the map, and a launch from the morning of its day. Never a vote, a place or a number of visits: a launch day is secret until it ends.'],
  ['Search', 'search', 'One word for a search, such as Space. Health, religion, politics and the like give nothing.'],
  ['Maps', 'go', 'The kind of a place, such as Museum. Never which one or where. A doctor, a church or a school gives nothing.'],
  ['Library', 'read', 'What an article is about, such as Animals. An article about a person gives nothing.'],
] as const;

export default function How() {
  const { graph } = useData();
  return (
    <Page title="How we count" about="What this site knows, and what it does not want to know." width="text">
      <VStack gap={8}>
        <List hasDividers>{RULES.map(([label, text]) => <ListItem key={label} label={label} description={text} />)}</List>
        <VStack gap={3}>
          <Heading level={2}>The sites</Heading>
          <List hasDividers>
            {SITES.map(([name, id, text]) => {
              const node = graph?.nodes[id];
              const isCounted = node?.p ?? Object.entries(graph?.nodes ?? {}).some(([o, n]) => id && n.w === 'topic' && o.startsWith(`${id}-`) && n.p);
              const state = id && id !== '-' ? (isCounted ? 'Counted' : 'Not enough people yet') : id ? 'On the map' : 'Not counted';
              return <ListItem key={name} label={name} description={text} endContent={<HStack gap={2} vAlign="center"><StatusDot variant={isCounted ? 'success' : id ? 'accent' : 'neutral'} label={state} /><Text type="supporting" color="secondary">{state}</Text></HStack>} />;
            })}
          </List>
        </VStack>
        <Text color="secondary">Everything is made again a few times a day{graph ? `, last on ${madeAt(graph.made)}` : ''}. The files are open: <Link href="/data/map.json" target="_blank">the map</Link> and <Link href="/data/history.json" target="_blank">the days</Link>. The decisions are <Link href="https://github.com/flisk-sh/trends/tree/main/docs/adr">on GitHub</Link>.</Text>
      </VStack>
    </Page>
  );
}
