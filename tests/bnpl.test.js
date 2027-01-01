import test from 'node:test';
import assert from 'node:assert/strict';
import { createBnplPlan, getBnplSummary, recordBnplPayment, settleBnplEarly } from '../src/utils/bnpl.js';

test('createBnplPlan generates exact integer-cent schedule', () => {
  const plan = createBnplPlan({
    merchant: 'Daraz',
    provider: 'Koko',
    totalAmount: 10000,
    downPayment: 0,
    installmentsCount: 3,
    purchaseDate: '2027-01-01T00:00:00.000Z',
  });
  assert.equal(plan.schedule.length, 3);
  const sum = plan.schedule.reduce((t, i) => t + i.amount, 0);
  assert.equal(Math.round(sum * 100), 1000000);
});

test('createBnplPlan clamps monthly due dates to the last day of shorter months', () => {
  const plan = createBnplPlan({
    totalAmount: 9000,
    installmentsCount: 3,
    purchaseDate: '2027-01-31T12:00:00.000Z',
  });

  assert.deepEqual(
    plan.schedule.map(item => new Date(item.dueDate).toISOString().slice(0, 10)),
    ['2027-02-28', '2027-03-31', '2027-04-30']
  );
});

test('recordBnplPayment handles partial and full payments', () => {
  const plan = createBnplPlan({
    merchant: 'ODEL',
    provider: 'Mintpay',
    totalAmount: 9000,
    installmentsCount: 3,
    purchaseDate: '2027-01-01T00:00:00.000Z',
  });
  const afterPartial = recordBnplPayment(plan, 1, 1000);
  assert.equal(afterPartial.schedule[0].status, 'partial');
  assert.equal(afterPartial.schedule[0].paidAmount, 1000);

  const settled = settleBnplEarly(afterPartial);
  assert.equal(settled.status, 'completed');
  assert.equal(getBnplSummary([settled]).outstanding, 0);
});
