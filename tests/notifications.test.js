import test from 'node:test';
import assert from 'node:assert/strict';

const TYPES = { DATE: 'date', MONTHLY: 'monthly', YEARLY: 'yearly' };

function buildTrigger(date, repeat) {
  const target = date instanceof Date ? date : new Date(date);
  const time = { hour: target.getHours(), minute: target.getMinutes() };
  if (repeat === 'once') return { type: TYPES.DATE, date: target };
  if (repeat === 'monthly') return { type: TYPES.MONTHLY, day: Math.min(target.getDate(), 28), ...time };
  return { type: TYPES.YEARLY, month: target.getMonth(), day: target.getDate(), ...time };
}

test('yearly trigger uses 0-indexed month for January and December', () => {
  const jan = buildTrigger(new Date(2027, 0, 15, 9, 30), 'yearly');
  assert.equal(jan.month, 0);
  assert.equal(jan.day, 15);
  assert.equal(jan.hour, 9);
  assert.equal(jan.minute, 30);

  const dec = buildTrigger(new Date(2027, 11, 25, 18, 0), 'yearly');
  assert.equal(dec.month, 11);
  assert.equal(dec.day, 25);
});

test('yearly trigger handles leap year Feb 29', () => {
  const leap = buildTrigger(new Date(2028, 1, 29, 8, 0), 'yearly');
  assert.equal(leap.month, 1);
  assert.equal(leap.day, 29);
});

test('monthly trigger clamps day to 28', () => {
  const monthly = buildTrigger(new Date(2027, 0, 31, 10, 0), 'monthly');
  assert.equal(monthly.day, 28);
});
