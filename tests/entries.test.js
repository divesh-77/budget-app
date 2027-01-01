import assert from 'node:assert/strict';
import test from 'node:test';
import { migrateBudgetData } from '../src/utils/budgetData.js';
import { recordEntry, submitOnce } from '../src/utils/entries.js';
import { getDuplicateTransactions } from '../src/utils/calculations.js';
import { filterAndSortTransactions } from '../src/utils/transactions.js';
const data = migrateBudgetData(null);
const draft = {
  id: 'x',
  type: 'expense',
  accountId: 'purse',
  date: '2027-01-31T18:30:00.000Z',
  selectedCategory: 'Food',
  merchant: 'Uber',
  note: '',
  enteredAmount: 30,
  preferences: data.preferences,
};
test('rapid taps while pending and after success save once, failure unlocks retry', async () => {
  const gate = { current: null };
  let calls = 0;
  const save = async () => {
    calls++;
    return true;
  };
  await Promise.all([submitOnce(gate, 's', save), submitOnce(gate, 's', save)]);
  await submitOnce(gate, 's', save);
  assert.equal(calls, 1);
  await assert.rejects(
    submitOnce(gate, 'retry', async () => {
      throw Error('failure');
    }),
  );
  await submitOnce(gate, 'retry', save);
  assert.equal(calls, 2);
});
test('manual choices beat merchants, automatic choices clear incompatible subcategories', () => {
  const auto = recordEntry(data, { ...draft, subcategory: 'Dining Out' });
  assert.equal(auto.items[0].category, 'Transport');
  assert.equal(auto.items[0].subcategory, null);
  const manual = recordEntry(data, {
    ...draft,
    manualOverride: true,
    subcategory: 'Dining Out',
  });
  assert.equal(manual.items[0].category, 'Food');
  assert.equal(manual.items[0].subcategory, 'Dining Out');
  assert.equal(recordEntry(manual, draft), manual);
});
test('unchanged edit keeps the historical conversion and receipt can be removed', () => {
  const first = recordEntry(data, {
    ...draft,
    enteredAmount: 1.2,
    receiptUri: 'local.jpg',
    preferences: { defaultCurrency: 'USD', exchangeRates: { USD: 301 } },
  });
  const edited = recordEntry(first, {
    ...draft,
    existing: first.items[0],
    receiptUri: null,
    enteredAmount: 1.17,
    initialAmount: '1.17',
    preferences: { defaultCurrency: 'USD', exchangeRates: { USD: 310 } },
  });
  assert.equal(edited.items[0].amount, 361.2);
  assert.deepEqual(edited.items[0].conversion, first.items[0].conversion);
  assert.equal(edited.items[0].receiptUri, null);
  assert.equal(first.items[0].receiptUri, 'local.jpg');
});
test('history filters and duplicate detection separate account, merchant, method and time', () => {
  const item = recordEntry(data, draft).items[0];
  const items = [
    item,
    { ...item, id: '2', merchant: 'PickMe' },
    { ...item, id: '3', accountId: 'boc' },
    { ...item, id: '4', paymentMethod: 'Cash' },
    { ...item, id: '5', date: '2027-01-31T17:00:00Z' },
    { ...item, id: '6' },
  ];
  assert.deepEqual(getDuplicateTransactions(items), [items.at(-1)]);
  assert.deepEqual(
    filterAndSortTransactions(items, {
      accountId: 'boc',
      merchant: 'Uber',
      startDate: '2027-02-01',
    }),
    [items[2]],
  );
});
