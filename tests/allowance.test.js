import test from 'node:test';
import assert from 'node:assert/strict';
import { homeLayout, groups, toggleModule } from '../src/utils/home.js';
import {
  receiveAllowance,
  saveAllowance,
  allowanceSummary,
} from '../src/utils/allowances.js';
import { migrateBudgetData } from '../src/utils/budgetData.js';
test('allowance is opt-in, scheduled income is absent until confirmed once', () => {
  const base = homeLayout();
  assert(!groups(base).flat().includes('allowance'));
  assert(groups(toggleModule(base, 'allowance')).flat().includes('allowance'));
  const a = {
    name: 'Family',
    id: 'a',
    accountId: 'purse',
    amount: '500',
    next: '2026-01-31',
    frequency: 'Monthly',
    budget: '350',
  };
  const plan = saveAllowance(migrateBudgetData(null), a);
  assert.equal(plan.items.length, 0);
  const received = receiveAllowance(
    plan,
    'a',
    a.next,
    new Date('2026-01-30T18:31Z'),
  );
  assert.equal(received.allowances[0].next, '2026-02-28');
  assert.equal(receiveAllowance(received, 'a', a.next), received);
  const data = {
    ...received,
    items: [
      ...received.items,
      { type: 'expense', amount: 210, accountId: 'purse', date: '2026-02-01' },
    ],
  };
  const s = allowanceSummary(data, data.allowances[0], '2026-02-14');
  assert.deepEqual(
    [s.start, s.days, s.remaining, s.guide],
    ['2026-01-31', 14, 290, 10],
  );
});
