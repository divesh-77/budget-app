import test from 'node:test';
import assert from 'node:assert/strict';
import { activity, precedingTotal } from '../src/utils/activity.js';

test('Colombo New Year starts the first YTD bucket before UTC midnight', () => {
  const now = new Date('2026-12-31T18:30:00Z');
  const items = [-1, 0, 86400000].map((ms, i) => ({
    type: 'expense',
    date: new Date(+now + ms).toISOString(),
    amount: 10 + i,
  }));
  const points = activity(items, 'YTD', now);
  assert.equal(points.length, 1);
  assert.equal(+points[0].date, +now);
  assert.equal(points[0].expense, 11);
  assert.equal(precedingTotal(items, 'expense', points[0].date, now), 10);
});
test('preceding equal days exclude transfers, income and the current period', () => {
  const now = new Date('2026-01-14T01:00:00Z');
  const items = [0, 1, 7, 8, 14].map((n) => ({
    type: 'expense',
    date: '2026-01-' + String(n || 1).padStart(2, '0') + 'T00:00Z',
    amount: n + 0.01,
  }));
  items.push(
    { ...items[0], type: 'income', amount: 100 },
    { ...items[1], type: 'transfer', amount: 100 },
  );
  const points = activity(items, '7D', now);
  assert.equal(points[0].date.toISOString(), '2026-01-07T18:30:00.000Z');
  assert.equal(precedingTotal(items, 'expense', points[0].date, now), 8.03);
});
