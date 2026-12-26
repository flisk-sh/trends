# 0002. Trends reads a public Analytics feed and is made of files

Status: Accepted (2026-12-26)

## In short

Analytics publishes `GET https://analytics.flisk.si/api/trends`: a short public list of catalogue pages with their number of people, already filtered by [ADR 0001](0001-trends-counts-topics-never-searches.md). A daily job reads it, adds the labels from the catalogues, writes `trends.json` and `history.json`, and deploys them as static files. The page is Astryx and has no Worker request of its own.

## Context

The whole Cloudflare account has 100,000 Worker requests a day and passed that on December 25 ([GEL ADR 0019](https://github.com/flisk-sh/gel/blob/main/docs/adr/0019-the-account-stays-under-the-workers-limit.md)). A count per search would add a request to every search. Files in `dist/` cost none, so Cilytics is made as files ([flisk-sh/cilytics](https://github.com/flisk-sh/cilytics)) and Trends is too.

Analytics already has what is needed and the rules for bots and for people who come back. It does not give an owner's numbers to another service without a key, but Analytics' own list of Flisk's issues is public with no key ([ADR 0012](https://github.com/flisk-sh/analytics/blob/main/docs/adr/0012-issues-are-shown-first-and-go-to-gel.md)).

## Decision

- **No service-to-service auth.** `/api/trends` holds only what ADR 0001 allows to be public: a site, a catalogue id, a day and a number of people at least 5. It gives no right to read visits, so a key would protect nothing. It is not an `/api/*` that an owner reads. If Trends ever needs a number that is not public, that is a new feed with an ADR in [flisk-sh/connectors](https://github.com/flisk-sh/connectors) first.
- **A mark for visits that may be counted.** Analytics adds one trailing field to a page view (`1` when the browser did not send Do Not Track or Global Privacy Control). The feed counts only visits with the mark, so a visit made before it exists, and every visit of a person who asked not to be counted, is out.
- **Catalogues are public files.** Trends reads `games.flisk.si`'s `public/catalog.json` and videos' `src/picks.js` from GitHub, once a day, in the job (a GitHub runner, not a Worker). An id that is not in them is dropped.
- **Files.** The job (`scripts/collect.ts`) runs inside the build (`wrangler.toml` `[build]`) and writes `public/data/trends.json` and `public/data/history.json`. It first reads yesterday's `history.json` from the live site, so history needs no branch and no database. If the feed or the site does not answer, the old files are kept and the page says when they are from.
- **A daily trigger.** `.github/workflows/refresh.yml` runs once a day and starts the shared deploy. Deploys use `flisk-sh/.github` `deploy-worker.yml`; the token comes from `flisk-sh/secrets`.
- **Six sources, honest status.** `trends.json` says for each of search, maps, library, videos, games and ranker whether it gives data, and if not, why: `ok`, `few` (not enough people yet) or `none` (nothing counted at the source yet). Today games and videos (our own films) can give data; search, maps, library and ranker are `none`.
- **Public page, no sign-in.** The sign-in routes of the template stay in the Worker but no screen needs them.

## Considered options

- **A Worker that counts topics in Durable Objects.** Rejected: a request per search on a spent budget, and a new store of what people did.
- **Read Analytics with its owner API.** Rejected: needs a key and would give raw paths, including search words on videos.
- **Commit the data to the repository.** Rejected: the main branch is held by the merge job, and a daily commit is noise.
- **Count at each site and post to Trends.** Not now. It is the right way for searches, and needs the ADR of [flisk-sh/connectors](https://github.com/flisk-sh/connectors) first.

## Consequences

- The page is at most a day old, and says so.
- Four of six sources have no numbers of people on day one, and say why.
- A game that is removed from the catalogue disappears from the next file.
