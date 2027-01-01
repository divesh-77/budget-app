import { suggestCategory } from './categorization.js';
import { dateKey } from './colombo.js';
import { formatColomboDate } from './financial.js';

export function filterAndSortTransactions(items, filters) {
  const search = (filters.search || '').trim().toLowerCase();
  const start = filters.startDate;
  const end = filters.endDate;
  const min = !filters.minAmount ? null : Number(filters.minAmount);
  const max = !filters.maxAmount ? null : Number(filters.maxAmount);

  const filtered = items.filter(item => {
    const date = dateKey(item.date);
    if (filters.accountId && filters.accountId !== 'all' && filters.accountId !== item.accountId) return false;
    if (filters.merchant && filters.merchant !== 'All' && filters.merchant !== item.merchant) return false;
    const category = String(item.category || '').toLowerCase();
    const note = String(item.note || '').toLowerCase();
    const merchant = String(item.merchant || '').toLowerCase();
    if (search && !category.includes(search) && !note.includes(search) && !merchant.includes(search)) return false;
    if (filters.category && filters.category !== 'All' && item.category !== filters.category) return false;
    if (filters.type && filters.type !== 'All' && item.type !== filters.type) return false;
    if (start && date < start) return false;
    if (end && date > end) return false;
    if (min !== null && Number(item.amount) < min) return false;
    if (max !== null && Number(item.amount) > max) return false;
    return true;
  });

  return [...filtered].sort((a, b) => {
    const dateDifference = new Date(b.date).getTime() - new Date(a.date).getTime();
    if (filters.sort === 'oldest') return -dateDifference;
    if (filters.sort === 'highest') return Number(b.amount) - Number(a.amount);
    if (filters.sort === 'lowest') return Number(a.amount) - Number(b.amount);
    return dateDifference;
  });
}

export function groupTransactionsByDate(items = []) {
  const sectionsByDate = new Map();
  for (const item of items) {
    const title = formatColomboDate(item.date);
    let section = sectionsByDate.get(title);
    if (!section) {
      section = { title, data: [], incomeCents: 0, expenseCents: 0 };
      sectionsByDate.set(title, section);
    }
    section.data.push(item);
    if (item.type === 'income') section.incomeCents += Math.round(Number(item.amount || 0) * 100);
    if (item.type === 'expense') section.expenseCents += Math.round(Number(item.amount || 0) * 100);
  }
  return [...sectionsByDate.values()].map(section => ({
    ...section,
    income: section.incomeCents / 100,
    expenses: section.expenseCents / 100,
  }));
}

export function duplicateTransaction(item) {
  const ordinary = { ...item };
  for (const key of ['bnplPlanId', 'downPayment', 'allocations', 'subscriptionId',
    'subscriptionKey', 'subscriptionPaymentKey', 'billingAmount', 'transferId',
    'allowanceId', 'occurrenceKey', 'templateId', 'checked']) delete ordinary[key];
  return {
    ...ordinary,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    date: new Date().toISOString(),
  };
}

export function getDefaultExpenseCategory(categories = {}) {
  if (categories.Food) return 'Food';
  const keys = Object.keys(categories);
  return keys[0] || 'Other';
}

export function resolveTransactionCategory({
  type,
  selectedCategory,
  note = '',
  rules = [], merchant = '', recentItems = [], aliases = {}, customMerchants = [],
  categories = {},
  manualOverride = false,
}) {
  if (type === 'income') return 'Income';
  const validSelected = categories[selectedCategory]
    ? selectedCategory
    : getDefaultExpenseCategory(categories);
  if (manualOverride) return validSelected;

  const suggestion = suggestCategory({note,merchant,rules,recentItems});
  const custom = merchant && customMerchants.find(m=>m.name.toLowerCase()===merchant.toLowerCase());
  const name = suggestion?.source==='rule'?suggestion.category:custom?.category || suggestion?.category;
  const category = aliases[name] || name;
  return Object.hasOwn(categories,category) ? category : validSelected;
}

export function buildEditedTransaction(existing, updates) {
  const type = updates.type || existing.type;
  return {
    ...existing,
    ...(updates.receiptUri !== undefined && { receiptUri: updates.receiptUri }),
    ...(updates.conversion && {conversion:updates.conversion}),
    ...(updates.accountId && { accountId: updates.accountId }),
    type,
    category: type === 'income' ? 'Income' : updates.category,
    subcategory: type === 'income' ? null : (updates.subcategory || null),
    ...(updates.merchant === undefined ? {} : { merchant: updates.merchant }),
    ...(updates.paymentMethod === undefined ? {} : { paymentMethod: updates.paymentMethod }),
    amount: updates.amount,
    note: String(updates.note || '').trim(),
    date: updates.date,
  };
}

export function applyTransactionEdit(items, existingId, updates) {
  let updated = false;
  const next = items.map(item => {
    if (item.id !== existingId) return item;
    updated = true;
    return buildEditedTransaction(item, updates);
  });
  return updated ? next : items;
}
