import test from 'node:test';
import assert from 'node:assert/strict';
import {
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
  assert.equal(toLkrAmount(10, 'USD'), 3000);
  const proj = getSubscriptionProjections(subs);
  assert.equal(proj.monthly, 4500);
  assert.equal(proj.annual, 54000);
  assert.equal(proj.activeCount, 2);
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
  const first = generateDueSubscriptionTransactions(subs, [], now);
  assert.equal(first.addedItems.length, 1);

  const second = generateDueSubscriptionTransactions(subs, first.addedItems, now);
  assert.equal(second.addedItems.length, 0);
});
