import { expect, test } from 'vitest';
import { faultFreeShare, summarizeDays, toChanges } from './statusDays';

const at = (hour: number) => new Date(2026, 10, 20, hour);

test('a day takes its worst level and counts the fault time', () => {
  const changes = toChanges([
    { at: at(0), text: 'No faults', level: 'ok' },
    { at: at(12), text: 'NO-Grid', level: 'fault' },
    { at: at(18), text: 'No faults', level: 'ok' },
  ]);
  const days = summarizeDays(changes, [at(0)], new Date(2026, 10, 21));
  expect(days[0].level).toBe('fault');
  expect(days[0].issues).toEqual(['NO-Grid']);
  expect(faultFreeShare(days)).toBe(0.75);
});
