import { afterEach, expect, test, vi } from 'vitest';
import { fetchChanges, STATUS_ROW_CAP } from './useStatusHistory';
import { summarizeDays, toChanges } from '../utils/statusDays';

const entry = (timestamp: string) => ({ timestamp, status_decoded: [] });

async function fetchWith(rows: number) {
  const body = {
    history: Array.from({ length: rows }, () => entry('2026-11-20T10:00:00.000Z')),
    before: entry('2026-11-01T10:00:00.000Z'),
  };
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json(body)));
  return fetchChanges('grid_fault_1', '/x', new Date(2026, 10, 2), new Date(2026, 10, 20), new AbortController().signal);
}

afterEach(() => vi.unstubAllGlobals());

test('the state before the range is used when the history is complete', async () => {
  expect((await fetchWith(STATUS_ROW_CAP - 1)).before).not.toBeNull();
});

test('days cut off by the row cap are unknown, not painted with the older state', async () => {
  const { before, entries } = await fetchWith(STATUS_ROW_CAP);
  expect(before).toBeNull();
  const [day] = summarizeDays(toChanges(entries), [new Date(2026, 10, 10)], new Date(2026, 10, 21));
  expect(day.level).toBe('unknown');
});
