import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseInstant, timestampView, cronPreview } from '../src/time-tools.ts';

test('timestamps distinguish epoch units and validate real explicit-offset calendar instants without rollover', () => {
  assert.equal(parseInstant('-0.001', 'seconds'), -1);
  assert.equal(parseInstant('1.001', 'seconds'), 1001);
  assert.equal(parseInstant('1001', 'milliseconds'), 1001);
  assert.equal(timestampView('8639999999999999', 'milliseconds', 'UTC').epochSeconds, '8639999999999.999');
  assert.equal(timestampView('2024-02-29T05:30:00+05:30', 'iso', 'Asia/Kolkata').utc, '2024-02-29T00:00:00.000Z');
  assert.equal(timestampView('0001-01-01T00:00:00Z', 'iso', 'UTC').utc, '0001-01-01T00:00:00.000Z');
  for (const bad of ['2023-02-29T00:00:00Z', '2024-04-31T00:00:00Z', '2024-01-01T24:00:00Z', '2024-01-01T00:00:00', '2024-01-01T00:00:60Z', '2024-01-01T00:00:00+24:00']) assert.throws(() => parseInstant(bad, 'iso'));
  assert.throws(() => parseInstant('1.1', 'milliseconds'));
  assert.throws(() => timestampView('0', 'seconds', 'Not/A_Zone'));
});
test('actual IANA formatting represents a DST transition as two instants, not ambiguous wall-time parsing', () => {
  const before = timestampView('2024-03-10T06:59:00Z', 'iso', 'America/New_York');
  const after = timestampView('2024-03-10T07:00:00Z', 'iso', 'America/New_York');
  assert.match(before.local, /01:59:00.*GMT-05:00/);
  assert.match(after.local, /03:00:00.*GMT-04:00/);
});
test('cron computes strictly future UTC minutes with Sunday aliases, list/range/step and traditional day rules', () => {
  assert.deepEqual(cronPreview('*/15 0 * * *', '2024-01-01T00:00:00Z').next, [
    '2024-01-01T00:15:00.000Z', '2024-01-01T00:30:00.000Z', '2024-01-01T00:45:00.000Z', '2024-01-02T00:00:00.000Z', '2024-01-02T00:15:00.000Z',
  ]);
  assert.equal(cronPreview('0 0 * * 7', '2024-01-06T00:00:00Z').next[0], '2024-01-07T00:00:00.000Z');
  assert.equal(cronPreview('0 0 2 * 1', '2024-01-01T00:00:00Z').next[0], '2024-01-02T00:00:00.000Z');
  assert.equal(cronPreview('0 0 */2 * 1', '2024-01-01T00:00:00Z').next[0], '2024-01-15T00:00:00.000Z');
  assert.equal(cronPreview('0,30 0-2/2 * * *', '2024-01-01T00:00:00Z').next[1], '2024-01-01T02:00:00.000Z');
});
test('cron reports honest limited horizons and rejects unsupported or malformed schedules', () => {
  const leap = cronPreview('0 0 29 2 *', '2024-02-28T00:00:00Z');
  assert.deepEqual(leap.next, ['2024-02-29T00:00:00.000Z']); assert.equal(leap.exhausted, true);
  assert.deepEqual(cronPreview('0 0 31 2 *', '2024-01-01T00:00:00Z').next, []);
  for (const expression of ['* * * *', '60 * * * *', '5/2 * * * *', '*,2 * * * *', '* * * JAN *', '* * * * 8', '*/0 * * * *']) assert.throws(() => cronPreview(expression, '2024-01-01T00:00:00Z'));
});
