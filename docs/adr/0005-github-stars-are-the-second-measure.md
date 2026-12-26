# 0005. GitHub stars are the second measure

Status: Accepted (2026-12-26). Adds to [0002](0002-trends-reads-a-public-analytics-feed-and-is-made-of-files.md) and [0003](0003-everything-has-a-label-and-the-page-is-a-map.md).

## Context

The owner asked for the charts and screens that Google Trends has. Our people numbers cannot fill them: on December 26, 2026 no game or film had five different people since counting began. Ranker has star counts of 2,500 products for each day since the middle of November, and our catalogues know when a game, a film or a website came.

| Google Trends | Here |
| --- | --- |
| Trending now: a table with volume, start and a small chart, to filter and export | **Trending now**: products and kinds by stars gained, today, in 7 or 30 days, by kind, with a small chart and a file to download |
| Explore: interest over time, compare | **Over time**: up to four topics, people or stars |
| Related topics, top and rising | Close to, and Rising close to |
| Year in Search | **The race**: the place of each kind, week by week, to play |
| Interest by region | Left out. A place next to a topic can point at one person ([0001](0001-trends-counts-topics-never-searches.md)) |
| No such thing | **The map**, and **What is new** |

## Decision

1. **Stars are a measure of their own.** Every screen says which one it shows. They are never added to people, compared with them or drawn in the same chart.
2. **Ranker works them out** ([its ADR 0002](https://github.com/flisk-sh/ranker/tree/main/docs/adr)), and Trends asks once for each refresh. Without an answer the last stars stay, with their date.
3. **A product may have its stars next to its name.** GitHub and Ranker show them to everybody. Its visits to our sites stay hidden ([0004](0004-more-sites-and-a-number-is-never-next-to-somebodys-product.md)).
4. **Over time opens with stars until there are people to show.**
5. **What is new counts our own things** by the day they came. A film counts in the month it was published, not when we found it.
6. **A download is a file** with a fixed address, such as `/data/products-week.csv`. A cell that a spreadsheet could take for a formula is made harmless.

## Considered options

- **Wait for people.** Rejected: empty charts for weeks.
- **Google's own numbers, or those of another tool.** Rejected: they are not about Flisk, and the terms do not allow it.
- **One number that mixes stars and people.** Rejected: nobody could say what it means.

## Consequences

- Ranker began on November 16, 2026. Days before that have almost no stars in its answer, so `firstRealDay` cuts them off. The first try did not, and said "first for 12 weeks" about five weeks.
- The build part has charts from the first day. Play and Watch have to wait for people.
- Stars can be bought. A product that jumps is not proof that people use it, and the page says only that it gained stars.
