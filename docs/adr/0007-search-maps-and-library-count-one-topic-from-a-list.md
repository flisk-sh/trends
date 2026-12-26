# 0007. Search, Maps and Library count one topic from a fixed list

Status: Accepted (2026-12-26). This is the decision that the consequences of [0001](0001-trends-counts-topics-never-searches.md) ask for. Every rule of 0001 stays.

## In short

When somebody searches, opens a place or reads an article, **the site itself** turns it into one word from a list that we wrote, such as "space" or "museum", or into nothing. Only that word leaves the page. What was typed, the name of the place and the title of the article do not. Trends shows a word when at least 5 different people met it on one day.

## Context

Search, Maps and Library were on the map as "not counted yet". The owner asked to finish them. They are the three sites where the words are the most private: on December 25, 2026 words that one person had searched for on videos.flisk.si were public for some hours. So nothing here may depend on a filter that recognises bad words.

Two facts of today shape the design. Analytics Engine takes 20 text fields in a record, and the 21st stopped all counting for half a day. And all Flisk sites share 100,000 Worker requests a day ([gel ADR 0019](https://github.com/flisk-sh/gel/blob/main/docs/adr/0019-the-account-stays-under-the-workers-limit.md)).

## Decision

1. **Matched at the source, by whole words, never by a model.**
   - **Search**: the Worker that already has the query compares its words with a list for each topic. One topic wins, or none. A draw is none. A query with a word about health, religion, politics, sex, violence, drugs or hate gives nothing, also when another word would match.
   - **Maps**: the kind of the opened place ("Cafe", "Museum") is looked up in a list. Doctors, hospitals, pharmacies, places of worship, schools, bars, casinos and anything else that says something about a person are not in the list, so they give nothing. The name, the address, the point on the map, the town and the country are not looked at.
   - **Library**: the short description that Wikipedia gives an article ("Species of mammal") is compared with a list of kinds of things. An article about a person gives nothing, and one with a word from the sensitive groups gives nothing. The title is only used to refuse, never to choose.
2. **What matches nothing is dropped there.** It is not stored, logged, or sent anywhere, and nobody counts how often it happened.
3. **It travels in a request that is sent anyway.** The page has the topic in `data-flisk-topic`. The tracker already sends one message about scrolling when a page closes, and puts the topic in it. That message is never sent when the browser sends Do Not Track or Global Privacy Control, and Analytics checks this again.
4. **Analytics accepts only ids from its own copy of the list**, for the site that they belong to. Bots, rented servers and owners are left out as for every visit.
5. **It is kept apart from the visits**, in a small table in the database and not in Analytics Engine: the day, the site, the topic, and a code for the person. No time of day, town, country, browser or page.
6. **The code cannot follow anybody.** It is made from a secret, the day, the site, **the topic**, the IP address and the browser. So two topics of one person have two codes, and so do two days. When the day is over the codes are deleted. Only a count stays, and only when it is 5 or more. It is kept for 90 days.
7. **5 different people on one day.** The code changes every day, so adding days up could count one person five times. The number is therefore that of the busiest day of the last seven, which is never too high. The page says "on one day".
8. **On Trends** a topic is a point under Search, Go or Read, next to the same subject in games and films. Its number is not added to anything. There is no number for the whole site, no hours, and no place, ever.

## Considered options

- **Send the query to Analytics and match it there.** Rejected: the words would leave the site.
- **Match in Trends.** Rejected for the same reason.
- **A new field on the visit record.** Rejected: that record has the town, the network and the minute, so a rare topic would stand next to them.
- **A request of its own for each search.** Rejected: it costs a Worker request, and nothing is gained.
- **A code for a whole week, to count people over seven days.** Rejected: it would follow a person for a week. The busiest day needs more visitors before something shows, and that is the right side to be wrong on.
- **A lower threshold until there are more visitors.** Rejected.
- **Service-to-service access.** Not needed: the browser sends the message, as it does today.

## Consequences

- Good: a mistake in a list can only show a wrong general word. It cannot show what somebody typed, because that is never sent.
- Bad: most searches match nothing, and we cannot say how many. Most days nothing passes 5 people, and the page says so.
- Bad: the lists are in a few languages and by hand. A language without words counts nothing.
- The list of ids is in two places, the site and Analytics, and a test in each holds it. A new topic needs a look at what it could say about a person.
- `PRIVACY.md` of Search, Maps, Library and Analytics changes in the same pull request as their code.
