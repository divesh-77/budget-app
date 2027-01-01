import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyBudgetChange,
  buildDefaultCategories,
  migrateBudgetData,
  parseBudgetData,
} from '../src/utils/budgetData.js';

test('migration preserves categories explicitly saved by the user', () => {
  const categories = {
    Food: { name: 'Food' },
    'My category': { name: 'My category' },
  };

  const migrated = migrateBudgetData({ version: 2, categories });

  assert.deepEqual(migrated.categories, categories);
  assert.equal(migrated.version, 3);
});

test('migration supplies default categories only when no category map exists', () => {
  const migrated = migrateBudgetData({ version: 2 });

  assert.deepEqual(migrated.categories, buildDefaultCategories());
});

test('migration rejects malformed stored records rather than substituting defaults', () => {
  assert.throws(() => migrateBudgetData([]), /must be an object/);
  assert.throws(() => migrateBudgetData({ items: null }), /invalid items list/);
});

test('invalid stored JSON is rejected and missing storage initializes defaults', () => {
  assert.throws(() => parseBudgetData('{not-json'), SyntaxError);
  assert.throws(() => parseBudgetData('null'), /must be a JSON object/);
  assert.deepEqual(parseBudgetData(null).items, []);
});

test('functional changes apply to the latest shared budget data', () => {
  const initial = migrateBudgetData(null);
  const afterBudgetUpdate = applyBudgetChange(initial, { budget: 12000 });
  const afterTransactionUpdate = applyBudgetChange(afterBudgetUpdate, current => ({
    ...current,
    items: [{ id: 'tx-1', amount: 500 }, ...current.items],
  }));

  assert.equal(afterTransactionUpdate.budget, 12000);
  assert.equal(afterTransactionUpdate.items.length, 1);
});
