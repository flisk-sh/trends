# 0006. Search first, one choice of time, and every product

Status: Accepted (2026-12-26). Changes the first screen of [0003](0003-everything-has-a-label-and-the-page-is-a-map.md) and adds to [0005](0005-github-stars-are-the-second-measure.md).

## Context

The owner used the site and said three things: some MCP servers and tools are not there, one cannot look by day, by week or by year, and that this is behind "Over time" is "not intuitive at all". All three were right.

- 540 of the 2,556 products of Ranker were not on the map. 498 had no kind, and the build left them out and only said so in its log. Our own MCP servers, such as Link Preview Check, were never added.
- Only the 60 fastest products had numbers.
- The time was chosen on another screen, with other words on each screen: "By hour", "7 days", "90 days".

## Decision

1. **Search is the first thing on every page of the map**, with "Search a topic, a tool or an MCP server" in it. Topics come before products, and the larger product before the smaller one.
2. **Day, Week, Month, Year** is one choice with the same four words on every screen. It stays while somebody goes on, and it is in the address (`?by=year`). It is not shown on a page where it would change nothing.
3. **A topic or product with numbers opens with its chart**, then a table of everything in it, and then its place on the map. The map stays the first screen.
4. **Every product of Ranker is on the map with its own line.** One without a kind is in "More tools". The lines are in one file for each wide kind, so a page reads 20 to 80 KB and not all of them.
5. **"Made by Flisk"** has our own apps and MCP servers. The servers are also with all the other MCP servers.
6. **"On Voto"** has the products that Voto lists, and the ones that launched there, from the day that its public board shows them. Only the name, the line about it and the day. No vote, place, score or number of visits, on any day, because a launch day is sealed and a moving number would give it away. This changes the "Voto stays out" of [0004](0004-more-sites-and-a-number-is-never-next-to-somebodys-product.md) for names, not for numbers. A launch that is planned but has not begun is not public, so it is not here.
7. **Over time is now Compare**, for up to four topics or products.

## What a time means

Stars come once a day, so "Day" is today against the day before, and says that there are no hours. "Year" goes by week. Ranker began on November 16, 2026, and until a year is full every number says since when, such as "since Nov 22", and not "in 12 months". A chart and its sum have whole weeks only, so that day moves a little. A change against the time before is shown only when we know all of that time.

## Considered options

- **Hours for stars.** Not possible: Ranker looks once an hour but keeps one number a day.
- **Stars from before November from another source.** Not now: GitHub gives them only page by page, for thousands of products.
- **Leave out what has no kind.** Rejected: people look for a name, and do not know that it has no label.

## Consequences

- The names that the filter of [0001](0001-trends-counts-topics-never-searches.md) stops are still left out.
- A new MCP server of ours comes by itself when it is in the catalogue of Flisk Tools, and otherwise needs a line in `scripts/collect.ts`.
