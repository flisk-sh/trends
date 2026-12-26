// The files that a deploy makes a few times a day (scripts/collect.ts). Read once, then shared by all screens.
import { useEffect, useState, useSyncExternalStore } from 'react';
import type { MapFile, Series, Week } from '../scripts/map.ts';
import { NO_STARS, type LinesFile, type StarsFile } from '../scripts/stars.ts';
import { graphOf, type Graph } from './way.ts';

export interface Data { graph?: Graph; weeks?: Week[]; series?: Series; stars?: StarsFile; countedAt?: string; error?: string }
let data: Data = {};
let isAsked = false;
const listeners = new Set<() => void>();
const set = (next: Data) => { data = next; listeners.forEach((tell) => tell()); };

async function read<T>(name: string): Promise<T> {
  const res = await fetch(`/data/${name}.json`);
  // An address without a file answers with the page itself.
  if (!res.ok || !res.headers.get('content-type')?.includes('json')) throw new Error(`The file "${name}" is not there.`);
  return res.json() as Promise<T>;
}

export async function load() {
  isAsked = true;
  set({});
  try {
    const [map, weeks, people, series, stars] = await Promise.all([read<MapFile>('map'), read<Week[]>('history').catch(() => []), read<{ at?: string }>('people').catch(() => ({ at: undefined })), read<Series>('series').catch(() => ({ hour: [], day: [] })), read<StarsFile>('stars').then((s) => ({ ...NO_STARS, ...s })).catch(() => NO_STARS)]);
    set({ graph: graphOf(map), weeks, series, stars, countedAt: people.at });
  } catch (e) { set({ error: e instanceof Error ? e.message : 'The map could not be read.' }); }
}

export function useData(): Data {
  return useSyncExternalStore((tell) => {
    listeners.add(tell);
    if (!isAsked) void load();
    return () => { listeners.delete(tell); };
  }, () => data);
}

const lines = new Map<string, Promise<LinesFile | null>>();
/** The lines of the products of these wide kinds. They are read when a page needs them, and once. */
export function useLines(kinds: (string | undefined)[]): { files: Record<string, LinesFile>; isLoading: boolean } {
  const key = [...new Set(kinds.filter((k) => k !== undefined))].sort((a, b) => (a < b ? -1 : 1)).join(' ');
  const [got, setGot] = useState<{ key: string; files: Record<string, LinesFile> }>({ key: '', files: {} });
  useEffect(() => {
    let isOn = true;
    const ids = key.split(' ').filter(Boolean);
    void Promise.all(ids.map((id) => {
      const known = lines.get(id) ?? read<LinesFile>(`lines-${id}`).catch(() => { lines.delete(id); return null; });
      lines.set(id, known);
      return known;
    })).then((all) => { if (isOn) setGot({ key, files: Object.fromEntries(ids.flatMap((id, i) => { const f = all[i]; return f ? [[id, f]] : []; })) }); });
    return () => { isOn = false; };
  }, [key]);
  return { files: got.files, isLoading: got.key !== key };
}
