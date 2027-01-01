import test from 'node:test';
import assert from 'node:assert/strict';
import { migrateBudgetData } from '../src/utils/budgetData.js';
import { createWriter } from '../src/utils/writeQueue.js';
import {
  pack,
  unpack,
  mergeBackup,
  importCSV,
  parseCSV,
  toCSV,
} from '../src/utils/backup.js';
const base = migrateBudgetData(null);
const data = {
  ...base,
  items: [
    {
      id: '1',
      date: '2026-02-12T12:00:00.000Z',
      amount: 2.51,
      accountId: 'purse',
      category: 'Food',
      type: 'expense',
      note: 'Rice, "tea"\nand more',
      receiptUri: 'data:image/png;base64,AAAA',
    },
  ],
};
test('JSON restores attachments and full preferences without duplicate entries', () => {
  const copy = unpack(pack(data));
  assert.deepEqual(copy.items, data.items);
  assert.deepEqual(copy.preferences, data.preferences);
  assert.equal(mergeBackup(data, copy).data.items.length, 1);
  assert.throws(() =>
    mergeBackup(data, { ...copy, items: [{ ...copy.items[0], amount: 45 }] }),
  );
});
test('reject malformed, duplicate, unsupported backups before publication', () => {
  for (const value of [
    {},
    { ...data, items: [...data.items, ...data.items] },
    { ...data, items: [{ ...data.items[0], amount: null }] },
    { ...data, version: 10000 },
  ])
    assert.throws(() => unpack(pack(value)));
});
test('CSV round trips quotes and line breaks, skips repeated imports and rejects invalid dates', () => {
  const csv = parseCSV(toCSV(data));
  assert.equal(importCSV(base, csv).data.items[0].note, data.items[0].note);
  assert.equal(importCSV(data, csv).skipped, 1);
  assert.throws(() =>
    importCSV(
      base,
      parseCSV('date,amount,category,type\n2025-02-29,1,Food,expense'),
    ),
  );
});
test('failed writes never publish or poison a queued functional change', async () => {
  let saved = base;
  const persist = createWriter(
    () => saved,
    async (d) => {
      if (d.budget === 5) throw Error('full');
    },
    (d) => (saved = d),
  );
  const failure = persist({ budget: 5 });
  const success = persist((d) => ({ ...d, budget: d.budget + 1 }));
  await assert.rejects(failure);
  await success;
  assert.equal(saved.budget, 1);
});
