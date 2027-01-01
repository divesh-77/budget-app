import test from 'node:test';
import assert from 'node:assert/strict';
import { widgetSnapshot } from '../src/utils/widget.js';
import { initialAccounts } from '../src/utils/accounts.js';
test('widget excludes personal records and defaults to hidden, even with a saved lock', () => {
  const data = {
    ...initialAccounts(),
    items: [
      {
        type: 'expense',
        amount: 50,
        accountId: 'purse',
        note: 'private',
        date: '2026-01-31T18:31Z',
      },
    ],
    preferences: {},
  };
  assert.deepEqual(widgetSnapshot(data, false), { balance: '••••' });
  data.preferences.widgetAmounts = true;
  assert.deepEqual(widgetSnapshot(data, true), { balance: '••••' });
  const snapshot = widgetSnapshot(data, false, '2026-02-01T00:00Z');
  assert.equal(snapshot.spent, '50');
  assert.ok(!JSON.stringify(snapshot).includes('private'));
  data.preferences.amountsVisible = false;
  assert.deepEqual(widgetSnapshot(data, false), { balance: '••••' });
});
