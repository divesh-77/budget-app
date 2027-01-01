import test from 'node:test';
import assert from 'node:assert/strict';
import {
  due,
  saveTemplate,
  processOccurrence,
  postAutomatic,
  validatePlans,
} from '../src/utils/recurring.js';
import { migrateBudgetData } from '../src/utils/budgetData.js';
import { planReminders } from '../src/utils/planReminders.js';
const base = migrateBudgetData(null);
const t = {
  id: 'rent',
  name: 'Rent',
  accountId: 'purse',
  amount: '700.15',
  type: 'expense',
  category: 'Food',
  frequency: 'Monthly',
  next: '2024-01-31',
  end: '2024-03-31',
  reminder: true,
};
test('recurring rejects orphan references and auto is opt-in', () => {
  const a = saveTemplate(base, t);
  assert.equal(postAutomatic(a, '2024-04-01'), a);
  assert.throws(() => saveTemplate(base, { ...t, accountId: 'missing' }));
  assert.throws(() => validatePlans({ ...a, templates: [t, t] }));
  const b = processOccurrence(a, t.id, t.next, '2024-02-01');
  assert.equal(b.templates[0].next, '2024-02-29');
  assert.equal(processOccurrence(b, t.id, t.next, '2024-02-01'), b);
  assert.equal(planReminders(b, 0).length, 1);
});
test('restart, end date, privacy-safe reminders, idempotence and pausing', () => {
  const a = saveTemplate(base, { ...t, auto: true });
  const b = postAutomatic(a, '2024-05-01');
  assert.equal(b.items.length, 3);
  assert.equal(new Set(b.items.map((i) => i.id)).size, 3);
  assert.equal(b.templates[0].lastProcessed, '2024-03-31');
  assert(!due(b.templates[0], '2024-05-01'));
  const restored = validatePlans(
    migrateBudgetData(JSON.parse(JSON.stringify(b))),
  );
  assert.equal(postAutomatic(restored, '2024-05-01'), restored);
  assert.equal(planReminders(b, 0).length, 0);
  const paused = saveTemplate(a, { ...t, paused: true, auto: true });
  assert.equal(postAutomatic(paused, '2024-04-01'), paused);
  assert(!JSON.stringify(planReminders(a, 0)).includes(t.name));
});
