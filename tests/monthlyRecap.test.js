import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMonthlyRecap, getPreviousMonthKey } from '../src/utils/monthlyRecap.js';

test('getPreviousMonthKey handles year rollover', () => {
  assert.equal(getPreviousMonthKey('2026-01'), '2025-12');
  assert.equal(getPreviousMonthKey('2026-05'), '2026-04');
});

test('buildMonthlyRecap aggregates income, expenses, transfers, and comparisons in Colombo time', () => {
  const data = {
    limits: { Food: 15000, Transport: 5000 },
    goals: [{ id: 'g1', target: 10000, saved: 4000 }],
    items: [
      { id: '1', type: 'income', amount: 50000, category: 'Income', date: '2026-05-02T09:00:00+05:30' },
      { id: '2', type: 'expense', amount: 4500, category: 'Food', merchant: 'Keells', date: '2026-05-03T12:00:00+05:30' },
      { id: '3', type: 'expense', amount: 1500, category: 'Transport', merchant: 'PickMe', date: '2026-05-04T18:00:00+05:30' },
      { id: '4', type: 'expense', amount: 2000, category: 'Subscriptions', subscriptionId: 's1', date: '2026-05-05T10:00:00+05:30' },
      { id: '5', type: 'expense', amount: 10000, category: 'Transfer', isTransfer: true, date: '2026-05-06T10:00:00+05:30' },
      { id: '6', type: 'expense', amount: 3000, category: 'Food', merchant: 'Keells', date: '2026-04-15T10:00:00+05:30' },
    ],
  };

  const recap = buildMonthlyRecap(data, '2026-05');
  assert.equal(recap.totalIncome, 50000);
  assert.equal(recap.totalExpenses, 8000);
  assert.equal(recap.netCashFlow, 42000);
  assert.deepEqual(recap.biggestCategory, { name: 'Food', amount: 4500 });
  assert.equal(recap.mostUsedMerchant.name, 'Keells');
  assert.equal(recap.subscriptionSpending, 2000);
  assert.equal(recap.transportSpending, 1500);
  assert.equal(recap.budgetUtilization.percentage, 30);
  assert.equal(recap.previousMonth.totalExpenses, 3000);
  assert.equal(recap.previousMonth.expenseDelta, 5000);
  assert.equal(recap.savingsGoalProgress.percentage, 40);
});
