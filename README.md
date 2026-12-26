# Flisk Trends

What people are into on Flisk: https://trends.flisk.si

A map of what people play, watch and build. One thing is in the middle, what it leads to is around it, and it goes on: Games, Puzzle, Merge, one game, Food, a film about food. No searches, no names, and a number of people only from 5 on.

## How it works

1. Every site labels its own things: [games](https://github.com/flisk-sh/games/blob/main/public/kinds.json), [videos](https://github.com/flisk-sh/videos/blob/main/src/subjects.js), [ranker](https://github.com/flisk-sh/ranker/blob/main/src/kinds.js), and the categories of Flisk Tools, Command Comparer, Flisk Learn and Websites.
2. `scripts/collect.ts` reads them and the public list of [Flisk Analytics](https://analytics.flisk.si/api/trends) a few times a day, as part of the deploy, and writes the files under `/data/`: the map, the numbers of people, the GitHub stars from Ranker, and the tables to download.
3. The page reads the files. A visit runs no Worker.

| | |
| --- | --- |
| `scripts/map.ts` | Makes the map, and holds the smallest number of people |
| `scripts/shelves.ts` | The sites whose things go on the map in the same way. A new site starts here |
| `scripts/subjects.ts` | What joins the sites: which labels are about space, food or history |
| `scripts/safety.ts` | What is never shown |
| `src/way.ts` | Where one can go from a point |

## Run it

```bash
bun install
bun scripts/collect.ts
bun run dev
```

`bun run check` runs the lint, the types, the tests and the build. It needs no network.

Why it is like this: [docs/adr](docs/adr). It is made from [flisk-sh/portal-template](https://github.com/flisk-sh/portal-template): read its README for how a portal works, and never edit `kit/` here.
