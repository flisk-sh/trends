# 0003. Everything has a label, and the page is a map without an end

Status: Accepted (2026-12-26)

## In short

A visitor who presses Games wants to see what kinds of games, then the games, and then go on. So every site labels its own things from a short fixed list, Trends joins the lists by subject, and the page is a map: each point leads to others.

## Context: our things had no labels

Checked on December 26, 2026:

| Site | Things | What was wrong |
| --- | --- | --- |
| Games | 73 games | 46 were labelled with the AI model that made them, 23 with "Gaming" or "Entertainment" |
| Videos | 58 picks, 131 collected | A collected video had only its channel's topics, 16 lists for 131 videos |
| Ranker | 2,495 products | In a sample of 289, 107 had no GitHub topic, and 698 of 842 topics were used once |
| Library | Wikipedia's articles | No label of ours |
| Maps | Places | No label of ours |
| Search | What people type | Must not be kept, so there is nothing to label |

## Context: what ten other tools do

From their own help pages and public descriptions, not from using each of them:

| Tool | How you go deeper | What we take |
| --- | --- | --- |
| [Google Trends](https://support.google.com/trends/answer/4355000) | Related topics and queries, top or rising; compare terms; categories | A topic is a thing and not a word. "Rising" next to "top" |
| [Glimpse](https://meetglimpse.com/google-trends/alternatives/) | Adds volumes and alerts to Google Trends | Real numbers of people, not an index of 0 to 100 |
| [Exploding Topics](https://explodingtopics.com/blog/google-trends-alternatives) | A list of rising topics from several sites | Several sources in one view |
| [Pinterest Trends](https://help.pinterest.com/en/business/article/pinterest-trends) | Interest, then related trends on one graph | Labels people know: food, travel |
| [TikTok Creative Center](https://ads.tiktok.com/help/article/how-to-use-trends) | Industry, then one hashtag with related ones and "new to top 100" | "New" as a sign of its own |
| [Semrush Topic Research](https://semrush.com/kb/815-generating-content-ideas) | Cards, or a mind map around one topic | The mind map |
| [Ahrefs Keywords Explorer](https://help.ahrefs.com/en/articles/13040767-what-is-parent-topic-and-how-to-use-it) | Groups words under a parent topic, larger ones larger | One parent for each thing, size shows amount |
| [AlsoAsked](https://alsoasked.com/faqs) | A tree of questions, one level opens the next | See the next level before you press |
| [AnswerThePublic](https://neilpatel.com/blog/what-is-answer-the-public/) | A wheel of questions around one word | One thing in the middle |
| [Steam tags](https://steamdb.info/tags) | Many tags for a game, set by makers and players | More than one way into a game |

They start from words that people typed, and the way down ends after one to three levels. We cannot use typed words (ADR 0001), and we have something they do not: the things themselves, one press away.

## Decision

1. **The site that owns a thing labels it.** Two levels, `puzzle/merge`, from a fixed list in that repository, with a test: [games ADR 0001](https://github.com/flisk-sh/games/tree/main/docs/adr), [videos ADR 0017](https://github.com/flisk-sh/videos/tree/main/docs/adr), [ranker ADR 0001](https://github.com/flisk-sh/ranker/tree/main/docs/adr). Trends never guesses a label.
2. **Trends owns what joins them:** one short list of subjects (space, cities, food, history) and which label of which site belongs to each. So Space holds games, films and tools.
3. **The page is a map.** One thing is in the middle and what it leads to is around it, with the next level already visible. A game leads to its kind, its subjects and other games like it, so the way never ends. The page also gives the same as a list, for phones, keyboards and screen readers.
4. **Two numbers, never mixed.** The map counts things (70 games). People are a separate number, only from 5 people. So the map is full on the first day and honest about people.
5. **The race of topics** over the weeks is a second view, when there are weeks to show.
6. **Left out of the map:** games marked 18 and over, pages that are not games, and films about health, politics, religion, war or crime.
7. **The three sites without labels** get them from public lists when they start to count: an article takes the subject of its Wikipedia article, a place its city and its kind on OpenStreetMap, and a search only the label of the thing it matches here. A search that matches nothing is dropped.

## Considered options

- **One list of labels for all sites.** Rejected: "merge" means something in games and nothing in films. Only the subjects are shared.
- **A tree.** Rejected: it ends. Going from a game about food to a film about food is the point.
- **Groups made by a model.** Rejected for now: they change by themselves and nobody can review them. It could fill in the products without a kind later.
- **Show the map only where there are people.** Rejected: with our traffic it would be empty.

## Consequences

- Astryx has no map, so it becomes one new part of the kit in [flisk-sh/portal-template](https://github.com/flisk-sh/portal-template), like the chart, before the page is built.
- A new site can join by labelling its things and adding lines to the subjects.
- About a fifth of Ranker's products have no kind and are not on the map.
- **The ids are used outside of this site.** Flisk Ads reads `/data/history.json` and knows `play-<group>-<kind>`, `how-`, `about-`, `watch-<top>-<part>`. They come from the labels, so a renamed label in Games or Videos is a new id: tell flisk-sh/ads when one changes. A new label breaks nothing.
