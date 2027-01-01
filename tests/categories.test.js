import test from 'node:test';
import assert from 'node:assert/strict';
import { applyCategoryChange, groupCategories } from '../src/utils/categories.js';

test('groupCategories keeps built-in and custom categories visible exactly once', () => {
  const categories = {
    Food: { name: 'Food' },
    Transport: { name: 'Transport' },
    Other: { name: 'Other' },
    'My custom category': { name: 'My custom category' },
  };
  const groups = groupCategories(categories);
  const groupedNames = groups.flatMap(group => group.categories.map(([name]) => name));

  assert.deepEqual(groupedNames.sort(), Object.keys(categories).sort());
  assert.equal(groups.find(group => group.title === 'Transport').categories[0][0], 'Transport');
  assert.deepEqual(
    groups.find(group => group.title === 'Other & custom').categories.map(([name]) => name),
    ['Other', 'My custom category']
  );
});

test('applyCategoryChange updates items, rules, favorites, and limits on rename', () => {
  const data = {
    categories: { Food: { name: 'Food' }, Other: { name: 'Other' } },
    items: [{ id: '1', category: 'Food', amount: 500 }],
    rules: [{ id: 'r1', word: 'kottu', category: 'Food' }],
    favorites: [{ id: 'f1', category: 'Food', amount: 300 }],
    limits: { Food: 15000, Other: 5000 },
  };

  const result = applyCategoryChange(data, {
    categories: { Dining: { name: 'Dining' }, Other: { name: 'Other' } },
    renamedCategory: { from: 'Food', to: 'Dining' },
  });

  assert.equal(result.items[0].category, 'Dining');
  assert.equal(result.rules[0].category, 'Dining');
  assert.equal(result.favorites[0].category, 'Dining');
  assert.equal(result.limits.Dining, 15000);
  assert.equal(result.limits.Food, undefined);
});

test('applyCategoryChange reassigns items, rules, favorites, and drops limit on delete', () => {
  const data = {
    categories: { Food: { name: 'Food' }, Other: { name: 'Other' } },
    items: [{ id: '1', category: 'Food', amount: 500 }],
    rules: [{ id: 'r1', word: 'kottu', category: 'Food' }],
    favorites: [{ id: 'f1', category: 'Food', amount: 300 }],
    limits: { Food: 15000, Other: 5000 },
  };

  const result = applyCategoryChange(data, {
    categories: { Other: { name: 'Other' } },
    deletedCategory: { from: 'Food', to: 'Other' },
  });

  assert.equal(result.items[0].category, 'Other');
  assert.equal(result.rules[0].category, 'Other');
  assert.equal(result.favorites[0].category, 'Other');
  assert.equal(result.limits.Food, undefined);
  assert.equal(result.limits.Other, 5000);
});
