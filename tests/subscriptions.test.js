import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceBillingDate,
  generateDueSubscriptionTransactions,
  getSubscriptionProjections,
  toLkrAmount,
} from '../src/utils/subscriptions.js';

test('getSubscriptionProjections converts USD and calculates monthly/annual totals', () => {
  const subs = [
    { id: '1', name: 'Netflix', amount: 10, currency: 'USD', cycle: 'monthly', status: 'active' },
    { id: '2', name: 'Dialog TV', amount: 1500, currency: 'LKR', cycle: 'monthly', status: 'active' },
    { id: '3', name: 'Paused App', amount: 1000, currency: 'LKR', cycle: 'monthly', status: 'paused' },
  ];
  const exchangeRates = { LKR: 1, USD: 300 };
  assert.equal(toLkrAmount(10, 'USD', exchangeRates), 3000);
  const proj = getSubscriptionProjections(subs, exchangeRates);
  assert.equal(proj.monthly, 4500);
  assert.equal(proj.annual, 54000);
  assert.equal(proj.activeCount, 2);
  assert.equal(proj.unpricedCount, 0);
});

test('subscription projections identify currencies without a configured manual rate', () => {
  const subscription = {
    id: '1',
    amount: 10,
    currency: 'USD',
    cycle: 'monthly',
    status: 'active',
  };

  assert.throws(() => toLkrAmount(10, 'USD'), /valid LKR exchange rate/);
  assert.deepEqual(getSubscriptionProjections([subscription]), {
    monthly: 0,
    annual: 0,
    activeCount: 1,
    unpricedCount: 1,
  });
});

test('advanceBillingDate clamps month-end dates instead of overflowing', () => {
  assert.equal(
    advanceBillingDate('2027-01-31T12:00:00.000Z', 'monthly').slice(0, 10),
    '2027-02-28'
  );
  assert.equal(
    advanceBillingDate('2027-01-31T12:00:00.000Z', 'quarterly').slice(0, 10),
    '2027-04-30'
  );
});

test('generateDueSubscriptionTransactions prevents duplicates', () => {
  const subs = [
    {
      id: 's1',
      name: 'Spotify',
      amount: 5,
      currency: 'USD',
      cycle: 'monthly',
      status: 'active',
      nextBillingDate: '2027-01-01T00:00:00.000Z',
    },
  ];
  const now = new Date('2027-01-02T00:00:00.000Z');
  const rates = { LKR: 1, USD: 300 };
  const first = generateDueSubscriptionTransactions(subs, [], now, rates);
  assert.equal(first.addedItems.length, 1);

  const second = generateDueSubscriptionTransactions(subs, first.addedItems, now, rates);
  assert.equal(second.addedItems.length, 0);
});
