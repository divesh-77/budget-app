import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyTransactionEdit,
  buildEditedTransaction,
  filterAndSortTransactions,
  getDefaultExpenseCategory,
  groupTransactionsByDate,
  resolveTransactionCategory,
} from '../src/utils/transactions.js';

const CATEGORIES = {
  Food: { name: 'Food' },
  Transport: { name: 'Transport' },
  Bills: { name: 'Bills' },
};

test('resolveTransactionCategory respects manual selection over rules', () => {
  const rules = [{ id: '1', word: 'uber', category: 'Transport' }];
  const manual = resolveTransactionCategory({
    type: 'expense',
    selectedCategory: 'Food',
    note: 'Uber Eats dinner',
    rules,
    categories: CATEGORIES,
    manualOverride: true,
  });
  assert.equal(manual, 'Food');

  const auto = resolveTransactionCategory({
    type: 'expense',
    selectedCategory: 'Food',
    note: 'Uber ride',
    rules,
    categories: CATEGORIES,
    manualOverride: false,
  });
  assert.equal(auto, 'Transport');
});

test('resolveTransactionCategory forces Income for income type and validates expense categories', () => {
  assert.equal(
    resolveTransactionCategory({
      type: 'income',
      selectedCategory: 'Food',
      note: 'salary',
      rules: [{ word: 'salary', category: 'Bills' }],
      categories: CATEGORIES,
      manualOverride: false,
    }),
    'Income'
  );

  assert.equal(
    resolveTransactionCategory({
      type: 'expense',
      selectedCategory: 'Income',
      note: '',
      rules: [],
      categories: CATEGORIES,
      manualOverride: true,
    }),
    getDefaultExpenseCategory(CATEGORIES)
  );
});

test('applyTransactionEdit preserves id and prevents duplicate records when switching type', () => {
  const items = [
    { id: 'tx-1', type: 'expense', category: 'Food', subcategory: 'Lunch', amount: 1500, note: 'Rice', date: '2027-01-01T10:00:00.000Z' },
    { id: 'tx-2', type: 'income', category: 'Income', subcategory: null, amount: 50000, note: 'Salary', date: '2027-01-01T08:00:00.000Z' },
  ];

  const updated = applyTransactionEdit(items, 'tx-1', {
    type: 'income',
    category: 'Income',
    subcategory: 'Lunch',
    amount: 2000,
    note: 'Refund',
    date: '2027-01-01T11:00:00.000Z',
  });

  assert.equal(updated.length, 2);
  assert.equal(updated[0].id, 'tx-1');
  assert.equal(updated[0].type, 'income');
  assert.equal(updated[0].category, 'Income');
  assert.equal(updated[0].subcategory, null);
  assert.equal(updated[0].amount, 2000);
});

test('buildEditedTransaction trims note and keeps existing fields', () => {
  const edited = buildEditedTransaction(
    { id: 'a1', type: 'expense', checked: true, paymentMethod: 'Cash' },
    { type: 'expense', category: 'Bills', subcategory: 'CEB', amount: 4200, note: '  Jan bill  ', date: '2027-01-01T00:00:00.000Z', paymentMethod: 'LankaQR' }
  );
  assert.equal(edited.id, 'a1');
  assert.equal(edited.checked, true);
  assert.equal(edited.note, 'Jan bill');
  assert.equal(edited.paymentMethod, 'LankaQR');
});

test('merchant search finds transactions and edits preserve or update the merchant', () => {
  const transaction = {
    id: 'tx-3',
    type: 'expense',
    category: 'Groceries',
    amount: 950,
    note: 'Weekly shop',
    merchant: 'Keells',
    date: '2027-01-01T10:00:00.000Z',
  };
  const filters = {
    search: 'keells',
    category: 'All',
    type: 'All',
    startDate: '',
    endDate: '',
    minAmount: '',
    maxAmount: '',
    sort: 'newest',
  };

  assert.deepEqual(filterAndSortTransactions([transaction], filters), [transaction]);
  assert.equal(buildEditedTransaction(transaction, { amount: 1000, note: 'Updated' }).merchant, 'Keells');
  assert.equal(buildEditedTransaction(transaction, { amount: 1000, note: 'Updated', merchant: 'Cargills' }).merchant, 'Cargills');
});

test('groupTransactionsByDate uses Colombo day boundaries and cent-accurate totals', () => {
  const sections = groupTransactionsByDate([
    { id: 'late-utc', type: 'expense', amount: 10.1, date: '2027-01-01T20:00:00.000Z' },
    { id: 'early-next-utc', type: 'income', amount: 200, date: '2027-01-02T05:00:00.000Z' },
    { id: 'previous-day', type: 'expense', amount: 1, date: '2027-01-01T05:00:00.000Z' },
  ]);

  assert.equal(sections.length, 2);
  assert.deepEqual(sections[0].data.map(item => item.id), ['late-utc', 'early-next-utc']);
  assert.equal(sections[0].expenses, 10.1);
  assert.equal(sections[0].income, 200);
});
