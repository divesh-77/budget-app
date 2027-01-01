import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateBudgetData } from '../src/utils/budgetData.js';
import { postPayment, replaceLedgerItems } from '../src/utils/payments.js';
import { notice, restore } from '../src/utils/feedback.js';
import { duplicateTransaction } from '../src/utils/transactions.js';
import { createBnplPlan, getBnplSummary } from '../src/utils/bnpl.js';
import { advanceBillingDate } from '../src/utils/subscriptions.js';
const date = '2027-01-31T00:00:00.000Z';
const tx = { id: '1', date, type: 'expense', amount: 500, accountId: 'purse' };
const plan = createBnplPlan({
  id: 'p',
  totalAmount: 1000,
  installmentsCount: 2,
});
const data = migrateBudgetData({
  bnplPlans: [plan],
  subscriptions: [
    { id: 's', cycle: 'monthly', status: 'active', nextBillingDate: date },
  ],
});
const outstanding = (d) => getBnplSummary(d.bnplPlans).outstanding;
test('linked installment edit, settlement, deletion, Undo and ordinary copies', () => {
  const paid = postPayment(data, tx, { planId: 'p' });
  const item = paid.items[0];
  assert.equal(outstanding(paid), 500);
  assert.equal(item.allocations[0].installmentId, plan.schedule[0].id);
  assert.equal(duplicateTransaction(item).bnplPlanId, undefined);
  const removed = replaceLedgerItems(paid, [], item);
  assert.equal(outstanding(removed), 1000);
  assert.equal(
    outstanding(restore(removed, notice('delete', { item, index: 0 }))),
    500,
  );
  const partial = replaceLedgerItems(paid, [{ ...item, amount: 200 }], item);
  const settled = postPayment(
    partial,
    { ...tx, id: '2', amount: 800 },
    { planId: 'p' },
  );
  assert.equal(outstanding(settled), 0);
  assert.equal(settled.items[0].allocations.length, 2);
  assert.throws(() =>
    replaceLedgerItems(paid, [{ ...item, amount: 1200 }], item),
  );
});
test('deleted or reduced past subscription reopens only its period and skips later paid bills', () => {
  const pay = (base, id, due, amount = 500) =>
    postPayment(
      base,
      { ...tx, id, amount, subscriptionPaymentKey: 's|' + due },
      { subscriptionId: 's', billingDateIso: due },
    );
  const first = pay(data, 'a', date);
  const second = pay(first, 'b', first.subscriptions[0].nextBillingDate);
  assert.match(second.subscriptions[0].nextBillingDate, /2027-03-31/);
  const [later, item] = second.items;
  const removed = replaceLedgerItems(second, [later], item);
  assert.equal(removed.subscriptions[0].nextBillingDate, date);
  assert.deepEqual(
    restore(removed, notice('deleted', { item, index: 1 })),
    second,
  );
  const partial = replaceLedgerItems(
    second,
    [later, { ...item, amount: 300 }],
    item,
  );
  assert.equal(partial.subscriptions[0].nextBillingDate, date);
  assert.equal(pay(partial, 'c', date), partial);
  assert.match(
    pay(partial, 'c', date, 200).subscriptions[0].nextBillingDate,
    /2027-03-31/,
  );
  assert.equal(duplicateTransaction(item).subscriptionPaymentKey, undefined);
});
test('anchored monthly, leap, annual, quarterly and interval billing', () => {
  for (const year of [2027, 2028])
    for (const day of [29, 30, 31]) {
      const feb = advanceBillingDate(`${year}-01-${day}`, 'monthly');
      assert.equal(feb.slice(8, 10), year === 2027 ? '28' : '29');
      assert.equal(
        advanceBillingDate(feb, 'monthly', 30, day).slice(5, 10),
        '03-' + day,
      );
    }
  assert.match(advanceBillingDate('2028-02-29', 'yearly'), /^2029-02-28/);
  assert.match(advanceBillingDate('2028-10-31', 'quarterly'), /^2029-01-31/);
  assert.match(advanceBillingDate('2028-12-31', 'custom', 5), /^2029-01-05/);
});
test('unambiguous legacy payments link without changing balances', () => {
  const paid = {
    ...plan,
    purchaseDate: date,
    schedule: plan.schedule.map((row, i) =>
      i ? row : { ...row, paidAmount: 500 },
    ),
  };
  const row = {
    ...tx,
    id: 'bnpl-payment-old',
    merchant: plan.provider,
    subcategory: plan.provider,
  };
  const restored = migrateBudgetData({ bnplPlans: [paid], items: [row] });
  assert.equal(restored.items[0].bnplPlanId, 'p');
  assert.equal(outstanding(restored), 500);
  assert.equal(
    outstanding(replaceLedgerItems(restored, [], restored.items[0])),
    1000,
  );
  assert.equal(
    migrateBudgetData({ bnplPlans: [paid, { ...paid, id: 'q' }], items: [row] })
      .items[0].bnplPlanId,
    undefined,
  );
});
