# 0004. More sites, and a number is never next to somebody's product

Status: Accepted (2026-12-26). Adds to [0001](0001-trends-counts-topics-never-searches.md) and [0003](0003-everything-has-a-label-and-the-page-is-a-map.md).

## Context

The owner asked for Flisk Tools, Command Comparer and others such as Voto. We looked at what each site has, what its addresses hold, and how many people came in 30 days:

| Site | People | Things | On the map | People counted |
| --- | --- | --- | --- | --- |
| Ranker | 218 | 2,495 products | Yes, since the first day | Now, by kind |
| Flisk Tools | 311, most of them robots | 375 dev tools and 400 agent skills, in 55 categories | Yes | Yes, by category |
| Command Comparer | 23 | 16 comparisons of 42 tools | Yes, next to the tools in them | Yes |
| Flisk Learn | 6 | 18 courses and 6 paths | Yes | Yes |
| Websites | 294 | 132 sites made with AI, all on one page | Yes, without the games and model tests | No: one page does not say what was looked at |
| Voto | 9 | None at the moment | No | **No** |

## Decision

1. **A shelf.** A site with a list of things in parts becomes one entry in `scripts/shelves.ts`. The map code does not know the sites one by one.
2. **One product, one point.** Ranker and Flisk Tools list the same repositories. The point has the address of the repository as its id, and both kinds of labels.
3. **A single thing has a number only when it is our own work:** a game page, a comparison, a course, a path. A product, a tool, a skill or a website can belong to one person, so its people go to its kind and its category. Films stay without a number too.
4. **Analytics gives a code instead of an address** for these sites, because the address of a product has its owner's name in it, and because anybody can put a text after the slash. `scripts/code.ts` makes the same codes from our catalogues. What does not match is dropped.
5. **Voto stays out.** Its promise is that no count, rank or other moving sign shows before a launch day ends. The visits to a launch are such a sign. After a day is revealed Voto shows the results itself.

## Considered options

- **Show the number next to a product.** It is the most interesting number we have: three product pages on Ranker had more than 40 people in 30 days. Rejected, because this is the rule for films as well, and an unknown maker did not ask to be measured in public. The owner can decide this again; it is one word in `scripts/shelves.ts` and a line in `scripts/map.ts`.
- **Voto, but only after the day.** Possible later, from Voto's own public results and not from visits.
- **Pages, Host and Chat.** Rejected: what is there was made by visitors and can be private.

## Consequences

- The build part of the map can have numbers for the first time.
- A person who opens a product on Ranker and on Flisk Tools counts twice in "Build". The page says that this can happen.
- The numbers start when the change in Analytics is live. Older visits have no mark.
