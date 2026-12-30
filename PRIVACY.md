# Privacy

What trends.flisk.si knows and keeps. This page is kept by hand: change it when the site keeps something else.

## What this site shows

- **Things of our own catalogues**: games, films, products, tools, agent skills, comparisons, courses and websites, from games, videos, ranker, tools, cmd, learn and websites.flisk.si, with the labels that those sites give them. All of it is public there.
- **Numbers of people.** How many different people opened a game, or something with a certain label, in 7 days. A number shows only from 5 people on. We never show how many people opened one film, or one product, tool, skill or website.

- **Topics of Search, Maps and Library.** Those sites turn a search, an opened place or an article into one general word from a list, such as "space" or "museum", or into nothing. Only that word leaves them. A number shows when at least 5 different people met a word on one day. What people type, the name of a place and the title of an article never come here ([ADR 0007](docs/adr/0007-search-maps-and-library-count-one-topic-from-a-list.md)).
- **GitHub stars** of the products on Ranker, by day. GitHub shows them to everybody. They have nothing to do with visits to Flisk.

The numbers of people come from a public list of Flisk Analytics, which holds only a thing of these catalogues and a number of people from 5 on. Where the address of a thing has somebody's name in it, the list has a code instead. It has no search words, names, places, devices or visits. People whose browser sends Do Not Track or Global Privacy Control are in no number. [What Flisk Analytics keeps](https://github.com/flisk-sh/analytics/blob/main/PRIVACY.md).

## What this site keeps

For 90 days, one line for each day: a label, such as "Puzzle", and its number of people from 5 on. It is public at `/data/history.json`. Nothing about a person is in it.

## Your visit

Flisk Analytics counts a visit to this site like a visit to any Flisk site. The address of a page has the point of the map that you opened, such as `/on/play-puzzle`.

There is no sign-in here.

## The microphone

Press the microphone next to the search box and talk, and your words are typed into the box. A small frame of inference.flisk.si listens, only after you press it. It writes the words in your browser where it can, and then your voice stays on your device; the mic says so. Where it cannot, or while the model still loads, the sound goes to Flisk, which writes it down and does not keep it. Trends never gets the sound.

## When a page breaks

If a script of a page of this site fails in your browser, it tells trends.flisk.si, which writes a row to traces.flisk.si: the type of the error, a fixed sentence about its kind, the script and line, and the first part of the page's path. It never holds words of the error message, your name or IP address or anything you typed, and it is deleted after 14 days.

## In your browser

| Name | What it holds |
| --- | --- |
| `trends_mode` | Light, dark or the same as your computer |
| `trends_sidebar` | How wide the sidebar is, and if it is folded |

The way you took through the map stays in the open tab and is gone when you close it.

## Other services

The typeface, Flisk Sans, loads from GitHub (raw.githubusercontent.com, with its stylesheet from flisk.si), so GitHub receives your IP address. The bar at the top and its pictures come from flisk.si.

## Contact

Open an issue at https://github.com/flisk-sh/trends/issues. An issue is public.

Last changed: 2026-12-30
