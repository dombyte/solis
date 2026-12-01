import { useCallback, useRef, useState } from 'react';
import { format } from 'date-fns';
import { fetchChanges, type RangeChanges } from './useStatusHistory';

/** One status register to load. */
export interface OverviewSource {
  id: string;
  source: string;
}

export interface UseStatusOverviewResult {
  /** Changes per register id (missing when its request failed). */
  data: Map<string, RangeChanges>;
  /** "start/end" (yyyy-MM-dd) of the range `data` belongs to; null before the first load. */
  loadedKey: string | null;
  /** Names the registers whose history failed to load. */
  error: string | null;
  /** Loads [start, end] for every register (one request each, in parallel). */
  load: (start: Date, end: Date) => Promise<void>;
  abort: () => void;
}

/** Identifies a loaded range ("2026-10-19/2026-11-17"). */
export function rangeKey(start: Date, end: Date): string {
  return `${format(start, 'yyyy-MM-dd')}/${format(end, 'yyyy-MM-dd')}`;
}

/** The change history of several status registers for the overview bars. */
export function useStatusOverview(sources: OverviewSource[]): UseStatusOverviewResult {
  const [data, setData] = useState<Map<string, RangeChanges>>(new Map());
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const dataKeyRef = useRef<string | null>(null);

  const load = useCallback(async (start: Date, end: Date) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const results = await Promise.allSettled(
      sources.map(s => fetchChanges(s.id, s.source, start, end, controller.signal)),
    );
    if (controller.signal.aborted) return;
    const next = new Map<string, RangeChanges>();
    const failed: string[] = [];
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') next.set(sources[i].id, r.value);
      else failed.push(sources[i].id);
    });
    const key = rangeKey(start, end);
    const reload = dataKeyRef.current === key;
    dataKeyRef.current = key;
    // A failed reload of the shown range (e.g. offline) keeps what was loaded before.
    setData(prev => (reload ? new Map([...prev, ...next]) : next));
    setLoadedKey(key);
    setError(failed.length > 0 ? `History unavailable for: ${failed.join(', ')}` : null);
  }, [sources]);

  const abort = useCallback(() => abortRef.current?.abort(), []);

  return { data, loadedKey, error, load, abort };
}
