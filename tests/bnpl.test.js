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
