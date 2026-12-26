# 0001. Trends counts topics and known things, never what a person typed

Status: Accepted (2026-12-26)

## In short

Flisk Trends shows what people are into across Flisk's sites, added up. It never stores or shows a raw search, a user id, a place or a name of a private person. It shows only a number of people for a **label from a fixed list** or for a **game in our catalogue**, and only when **at least 5 different people** met it in the same week. Anything that matches nothing is dropped on the spot, not kept for later.

## Context

On December 25, 2026 words that one person searched for on videos.flisk.si were shown in a public list for under four hours, because they were "plain words" ([Analytics ADR 0012](https://github.com/flisk-sh/analytics/blob/main/docs/adr/0012-issues-are-shown-first-and-go-to-gel.md), correction). The shape of a text does not show that it is safe. So this site is built the other way round: nothing is public unless it **comes from a list we wrote or a catalogue we publish**.

What the sites keep today (read from their code and `PRIVACY.md`, December 26, 2026):

| Site | What it records about a visit | Search words kept? |
| --- | --- | --- |
| search.flisk.si | Two numbers (MCP calls per tool, Workers AI use). Page views go to Analytics without `?` and `#`. | No. The query is in `?q=`, which Analytics drops. |
| maps.flisk.si | A call counter; Analytics page views. | No. Places are in the page only for the visitor. |
| library.flisk.si | Nothing of its own; Analytics page views. The path holds an article title. | Article titles only, not queries. |
| videos.flisk.si | Nothing of its own. Analytics keeps the path, which holds the search words (`/search/<words>`) and a film (`/watch/<source>/<slug>/<id>`). | **Yes, in the path.** Raw paths there are sensitive. |
| games.flisk.si | Analytics page views; a game is `/play/<id>`. | No. |
| ranker.flisk.si | A database of products and counts; `rk_user` cookie for signed-in people. Analytics page views. | No visitor searches. |

Analytics also records page views of people who send Do Not Track or Global Privacy Control ([Analytics PRIVACY](https://github.com/flisk-sh/analytics/blob/main/PRIVACY.md)). Trends must not count them, so Analytics marks each new page view that may be counted for trends (ADR 0002).

## Decision

1. **What is counted.** Page views of pages that are **catalogue items**: `games.flisk.si/play/<id>` and our own films `videos.flisk.si/watch/vimeo/<slug>/<id>`. A path is read only when it has exactly one of those shapes and its id is in the catalogue that the site publishes. Everything else (search pages, free text, any other path) is not read at all.
2. **Where it is filtered.** First at the source, in Analytics (`/api/trends`): only these shapes, only Flisk's own sites, only visits that may be counted (no Do Not Track, no Global Privacy Control), bots and rented-address scrapers left out by the rules of [Analytics ADR 0007](https://github.com/flisk-sh/analytics/blob/main/docs/adr/0007-scrapers-on-rented-addresses-are-left-out.md), and no entry below the threshold. Then again in Trends before anything is written: ids that are not in the catalogue are dropped, the text of each entry goes through the safety check (below), and the threshold is checked again.
3. **Topics.** Each catalogue item brings its own labels from the site that owns it ([ADR 0003](0003-everything-has-a-label-and-the-page-is-a-map.md)). A label shows a number of people from 5 people. A game shows one from 5 people too. A film **never** shows a number next to its title, because the people in a documentary may be private people: films are counted by kind and subject. Below 5 there is no number; the feed does not carry it. A label's number adds up the people of its items, so a person who opens two games of one kind counts twice there. The page says so.
4. **Threshold.** 5 different people, counted as Analytics counts people ([ADR 0008](https://github.com/flisk-sh/analytics/blob/main/docs/adr/0008-a-person-who-comes-back-counts-once.md): a person who comes back counts once), never presses. The number is a constant in one place and a test fails if it is below 5.
5. **What is left out, always.** Adult, health, religion, a person's politics, hate, violence, self-harm and drugs. The check (`scripts/safety.ts`) runs on every label, in English, German, French, Spanish, Italian, Portuguese, Polish, Ukrainian, Russian, Slovenian, Turkish, Arabic and Hindi, on text with letters swapped for look-alikes and with spaces or dots between letters. It also removes emails, phone numbers, addresses, links and `@handles`. A label that fails is dropped, never shown with stars. Nothing from the visitor side is ever a name. Titles in our own catalogues are public on their own sites and may be on the page without a number.
6. **No place next to a topic.** No city, country, network or device is ever in a Trends file. Not even a country.
7. **Kept for 90 days.** Trends keeps, per day, the number of people per label that passed the threshold, for 90 days, in `data/history.json` of the published site, for labels only and not for single games. Nothing below the threshold is kept. Analytics keeps its records for three months already.
8. **Who can read what.** Everybody reads `map.json`, `people.json` and `history.json`: the same files the page uses. There is no sign-in and no private part. The files are made once a day by a job; no visit runs a Worker.
9. **Sources with no data are said so.** Search, maps, library and the video search words give no data yet, and the page says why in words (ADR 0002). Nothing is made up to fill them.

## Considered options

- **Count search words and filter the bad ones.** Rejected. This is the mistake of December 25. A filter that has to guess what is safe fails on one rare word from one person.
- **Show the most common searches above a threshold.** Rejected for the same reason, and because a common search in one language can be rare, private and sensitive in another.
- **Map free text to topics with a model.** Rejected: costs money per search, can be fooled, and sends words to another service. A fixed list can be read, tested and argued about.
- **A higher threshold, such as 20.** Not now: Flisk's traffic is small and nothing would show. The constant can go up in one line, and it is a decision that needs a new ADR to go *down*.
- **Show a city or country next to a topic.** Rejected: with few people a place with a rare topic points at one person.

## Consequences

- Good: nothing here can name a person, because nothing here ever held a name or a search.
- Good: honest empty states. Most days at first the page says "not enough people yet".
- Bad: the page cannot answer "what do people search for". It can answer "what do people open". Search and maps topics need counting at their own sites, one topic id at a time, with their own ADR and `PRIVACY.md` change; this decision gives the rules for it.
- Bad: with few visitors a topic appears and disappears with one more person. The page says it is a count of people in a week, not a ranking.
