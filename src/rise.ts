// What the numbers of stars say: sums, places and changes. Pure.
import type { StarsFile, Track } from '../scripts/stars.ts';
import type { Change } from './way.ts';

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
export const PERIODS = { day: 1, week: 7, month: 30, year: 365 } as const;
export type Period = keyof typeof PERIODS;
/** The same four words on every screen. */
export const WHEN: { value: Period; label: string; says: string }[] = [{ value: 'day', label: 'Day', says: 'today' }, { value: 'week', label: 'Week', says: 'in 7 days' }, { value: 'month', label: 'Month', says: 'in 30 days' }, { value: 'year', label: 'Year', says: 'in 12 months' }];
/** The first day in a year of ours: whole weeks, as in the chart, or every day that we have. */
export const yearFrom = (stars: StarsFile, isWeeks = true) => { const n = stars.days.length; return stars.days[isWeeks && n >= 7 ? n % 7 : 0] ?? ''; };
/** "in 7 days". A year that is not full yet says from when it counts. */
export const saysOf = (stars: StarsFile, period: Period, isWeeks = true) => (period === 'year' && stars.days.length && stars.days.length < 360 ? `since ${dayText(yearFrom(stars, isWeeks), 0)}` : WHEN.find((w) => w.value === period)?.says ?? '');
export const isPeriod = (p: unknown): p is Period => WHEN.some((w) => w.value === p);

/** The days of a kind as days and weeks, like those of a product. */
export function trackOf(gain: number[]): Track {
  const weeks = Math.min(52, Math.floor(gain.length / 7)), whole = gain.slice(gain.length - weeks * 7);
  return { d: gain.slice(-30), w: Array.from({ length: weeks }, (_, i) => sum(whole.slice(i * 7, i * 7 + 7))) };
}
/** What it gained in the period, or since we know it if that is shorter. */
export const gained = ({ d, w, y }: Track, period: Period) => (period === 'year' ? y ?? Math.max(sum(w), sum(d)) : sum(d.slice(-PERIODS[period])));
/** The same time before, only when we know all of it. */
export function gainedBefore({ d }: Track, period: Period): number | undefined {
  const n = PERIODS[period];
  if (n <= 7) return d.length >= 2 * n ? sum(d.slice(-2 * n, -n)) : undefined;
  return undefined;
}

const dayText = (last: string, back: number) => new Date(Date.parse(`${last}T00:00:00Z`) - back * 864e5).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' });
/** The rows of a chart. Stars come once a day, so a day is compared with the one before it, and a year goes by week. */
export function rowsOf(tracks: Record<string, Track>, period: Period, last: string): { at: string; [id: string]: string | number }[] {
  const all = Object.entries(tracks), isWeeks = period === 'year' && all.some(([, t]) => t.w.length > 1);
  const pick = (t: Track) => (isWeeks ? t.w : t.d);
  const n = Math.min({ day: 2, week: 7, month: 30, year: 52 }[period], Math.max(0, ...all.map(([, t]) => pick(t).length)));
  return Array.from({ length: n }, (_, i) => {
    const back = n - 1 - i, at = period === 'day' ? (back ? 'The day before' : dayText(last, 0)) : dayText(last, back * (isWeeks ? 7 : 1));
    return { at, ...Object.fromEntries(all.flatMap(([id, t]) => { const v = pick(t).at(-1 - back); return v === undefined ? [] : [[id, v]]; })) };
  });
}
/** What one point of a chart of stars is. */
export const eachOf = (period: Period) => ({ day: 'GitHub stars gained on this day and on the day before', week: 'GitHub stars gained on each of 7 days', month: 'GitHub stars gained on each of 30 days', year: 'GitHub stars gained in each week' })[period];

export interface Kind { id: string; gain: number; /** Left out when we do not know all of that time. */ before?: number; line: number[] }
/** The kinds by stars gained in the last days, with the same number of days before it. `isWide`: "AI agents", and not "Skills" in it. */
export function kindsOf(stars: StarsFile, period: Period, isWide: boolean): Kind[] {
  const n = PERIODS[period];
  return Object.entries(stars.kinds).filter(([id]) => (id.split('-').length === 2) === isWide)
    .map(([id, g]) => ({ id, gain: sum(g.slice(-n)), ...(g.length >= 2 * n && { before: sum(g.slice(-2 * n, -n)) }), line: g.slice(-30) }))
    .filter((k) => k.gain > 0).sort((a, b) => b.gain - a.gain || (a.id < b.id ? -1 : 1));
}

/** The narrow kinds that gained more, or less, than in the week before, the largest difference first. */
export function starChanges(stars: StarsFile): { up: Change[]; down: Change[] } {
  const all = kindsOf(stars, 'week', false).map((k) => ({ id: k.id, now: k.gain, before: k.before ?? k.gain })).sort((a, b) => Math.abs(b.now - b.before) - Math.abs(a.now - a.before));
  return { up: all.filter((c) => c.now > c.before), down: all.filter((c) => c.now < c.before) };
}

export interface Lap { at: string; day: string; gains: Record<string, number>; places: Record<string, number> }
/** The race: who gained most in each full week, the last one ending on the last day. */
export function laps(stars: StarsFile, most = 12): Lap[] {
  const wide = Object.entries(stars.kinds).filter(([id]) => id.split('-').length === 2);
  const weeks = Math.min(most, Math.floor(stars.days.length / 7));
  return Array.from({ length: weeks }, (_, i) => {
    const end = stars.days.length - (weeks - 1 - i) * 7, day = stars.days[end - 1] ?? '';
    const gains = Object.fromEntries(wide.map(([id, g]) => [id, sum(g.slice(end - 7, end))]));
    const order = wide.map(([id]) => id).sort((a, b) => (gains[b] ?? 0) - (gains[a] ?? 0) || (a < b ? -1 : 1));
    return { at: new Date(`${day}T00:00:00Z`).toLocaleDateString('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }), day, gains, places: Object.fromEntries(order.map((id, place) => [id, place + 1])) };
  });
}

export const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)}M` : n >= 1e4 ? `${Math.round(n / 1e3)}k` : n >= 1e3 ? `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}k` : String(n));
/** "+40%", "-12%", or "new" when there was nothing before. */
export const change = (now: number, before: number) => { if (!before) return now ? 'new' : '0%'; const p = Math.round((now / before - 1) * 100); return p > 999 ? 'over 10x' : `${p > 0 ? '+' : ''}${p}%`; };

/** The race in words. Only what the places say, never why. */
export function headline(all: Lap[], at: number, nameOf: (id: string) => string): { title: string; text: string } | null {
  const lap = all[at], last = all[at - 1];
  if (!lap) return null;
  const order = Object.keys(lap.places).sort((a, b) => (lap.places[a] ?? 0) - (lap.places[b] ?? 0));
  const [first, second] = order;
  if (!first || !lap.gains[first]) return null;
  let weeks = 1;
  while (at - weeks >= 0 && all[at - weeks]?.places[first] === 1) weeks++;
  const climber = last && order.filter((id) => id !== first).map((id) => ({ id, up: (last.places[id] ?? 0) - (lap.places[id] ?? 0) })).sort((a, b) => b.up - a.up)[0];
  return {
    title: weeks > 1 || !last ? `${nameOf(first)} stay first` : `${nameOf(first)} take the lead`,
    text: `They gained ${short(lap.gains[first])} GitHub stars this week${weeks > 1 ? `, first for ${weeks} weeks` : ''}.${second ? ` ${nameOf(second)} came next with ${short(lap.gains[second] ?? 0)}.` : ''}${climber && climber.up > 0 ? ` ${nameOf(climber.id)} went up ${climber.up} ${climber.up === 1 ? 'place' : 'places'}.` : ''}`,
  };
}

const cell = (v: string | number) => { const s = String(v); return /[",\n]|^[=+\-@]/.test(s) ? `"${s.replace(/^([=+\-@])/, "'$1").replaceAll('"', '""')}"` : s; };
/** A table for a spreadsheet. A cell that looks like a formula is made harmless. */
export const csv = (rows: (string | number)[][]) => `${rows.map((r) => r.map(cell).join(',')).join('\r\n')}\r\n`;

/** The two tables of "Trending now" as files: { "products-week.csv": "..." }. scripts/collect.ts writes them. */
export function tables(stars: StarsFile, nameOf: (id: string) => string): Record<string, string> {
  return Object.fromEntries((Object.keys(PERIODS) as Period[]).flatMap((p) => [
    [`products-${p}.csv`, csv([['product', 'address', 'kind', `stars gained in ${PERIODS[p]} days`, 'stars'], ...stars.products.filter((x) => x[p] > 0).sort((a, b) => b[p] - a[p]).map((x) => [x.name, x.at, x.kind ? nameOf(x.kind) : '', x[p], x.stars])])],
    [`kinds-${p}.csv`, csv([['kind', 'group', `stars gained in ${PERIODS[p]} days`, 'the same time before'], ...kindsOf(stars, p, false).map((k) => [nameOf(k.id), nameOf(k.id.split('-').slice(0, 2).join('-')), k.gain, k.before ?? ''])])],
  ]));
}
