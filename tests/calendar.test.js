import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarMonth, moveMonth } from '../src/utils/spendingCalendar.js';
test('calendar uses Colombo day boundaries, leap days and account filters', () => {
  const i = {
    type: 'income',
    accountId: 'purse',
    amount: 1.02,
    date: '2024-02-28T18:30Z',
  };
  const items = [
    i,
    { ...i, type: 'expense', accountId: 'bank', amount: 1.01 },
    { ...i, date: '2024-02-29T18:30Z' },
  ];
  const feb = calendarMonth(items, '2024-02');
  assert.equal(feb.days.length, 29);
  assert.equal(feb.net, 0.01);
  assert.equal(feb.days[28].items.length, 2);
  assert.equal(calendarMonth(items, '2024-02', 'bank').income, 0);
  assert.equal(calendarMonth(items, '2024-02', 'all', 'income').expense, 0);
  assert.equal(calendarMonth(items, '2024-03').income, 1.02);
  assert.equal(moveMonth('2025-01', -1), '2024-12');
});
