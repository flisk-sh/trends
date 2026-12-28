// The ethics gate for the map (flisk-sh/connectors ADR 0174): what was blocked on any Flisk site is on no list here either. The list is
// connectors.flisk.si/ethics/rules.json, and `ethics-rules.json` is a copy for when it cannot be read. The check, `ethics.js`, comes from
// flisk-sh/gel: never edit it here. It says nothing about what it left out, because the logs are public.
import COPY from './ethics-rules.json';
import { judge, loadRules } from './ethics.js';

export type Rules = typeof COPY;
/** Where a thing is from: an address, or a GitHub project as owner/name. */
interface From { url?: string; website_url?: string | null; repo?: string }

const isBlocked = (thing: string | null | undefined, rules: Rules) => Boolean(thing) && judge(thing, rules) === 'blocked';
export const allowed = <T extends From>(things: T[], rules: Rules = COPY): T[] =>
  things.filter((t) => ![t.url, t.website_url, t.repo && `github:${t.repo}`].some((from) => isBlocked(from, rules)));
export const readRules = (get: typeof fetch = fetch): Promise<Rules> => loadRules(get, COPY);
