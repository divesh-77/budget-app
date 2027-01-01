import test from 'node:test';
import assert from 'node:assert/strict';
import { suggestCategory } from '../src/utils/categorization.js';

test('suggestCategory recognizes Sri Lankan merchants and separates food delivery', () => {
  assert.equal(suggestCategory({ note: 'Keells groceries' }).category, 'Groceries');
  assert.equal(suggestCategory({ note: 'Uber Eats dinner' }).category, 'Food');
  assert.equal(suggestCategory({ note: 'Uber ride to office' }).category, 'Transport');
  assert.equal(suggestCategory({ note: 'PickMe Food lunch' }).category, 'Food');
  assert.equal(suggestCategory({ note: 'Koko installment' }).category, 'Buy Now, Pay Later');
  assert.equal(suggestCategory({ note: 'Ceypetco 92' }).category, 'Fuel');
});

test('manual selection always takes priority over automatic suggestions', () => {
  const result = suggestCategory({
    note: 'Keells',
    rules: [{ word: 'keells', category: 'Groceries' }],
    manualCategory: 'Shopping',
  });
  assert.equal(result.category, 'Shopping');
  assert.equal(result.source, 'manual');
});
