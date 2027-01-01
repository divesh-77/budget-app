import test from 'node:test';
import assert from 'node:assert/strict';
import { replaceLoan, outstanding } from '../src/utils/loans.js';
import { balances } from '../src/utils/accounts.js';
import { migrateBudgetData } from '../src/utils/budgetData.js';
for (const kind of ['Lent', 'Borrowed'])
  test(
    kind + ' principal, correction, settlement, reversal and undo are atomic',
    () => {
      const d = migrateBudgetData(null);
      const l = {
        id: 'a',
        name: 'K',
        date: '2025-06-01',
        accountId: 'purse',
        amount: 100,
        kind,
        payments: [],
      };
      const a = replaceLoan(d, null, l);
      const p = {
        id: 'p',
        date: '2025-06-02',
        accountId: 'boc',
        amount: 30.75,
      };
      const b = replaceLoan(a, l, { ...l, payments: [p] });
      assert.equal(outstanding(b.loans[0]), 69.25);
      assert.equal(b.items.length, 0);
      assert.equal(balances(b).combined, kind === 'Lent' ? -69.25 : 69.25);
      assert.throws(() => replaceLoan(b, l, l));
      assert.throws(() =>
        replaceLoan(b, b.loans[0], { ...l, payments: [{ ...p, amount: 101 }] }),
      );
      const c = replaceLoan(b, b.loans[0], {
        ...l,
        payments: [{ ...p, amount: 100 }],
      });
      assert.equal(balances(c).combined, 0);
      assert.equal(outstanding(c.loans[0]), 0);
      const cancelled = replaceLoan(b, b.loans[0], null);
      assert.equal(cancelled.adjustments.length, 0);
      assert.deepEqual(replaceLoan(cancelled, null, b.loans[0]), b);
    },
  );
