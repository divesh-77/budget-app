import { migrateBudgetData } from './budgetData.js';
import { STORAGE_VERSION } from '../constants/budget.js';
import { normalizeCustomTheme } from './theme.js';

const lists = [
  'accounts',
  'items',
  'transfers',
  'adjustments',
  'goals',
  'debts',
  'bills',
  'rules',
  'favorites',
  'subscriptions',
  'bnplPlans',
  'customMerchants',
  'templates',
  'allowances',
  'loans',
];
const object = (v) => v && typeof v === 'object' && !Array.isArray(v);
const amount = (v) =>
  typeof v === 'number' && Number.isSafeInteger(Math.round(v * 100));
const validDate = (v) =>
  typeof v === 'string' && Number.isFinite(Date.parse(v));
const safeName = (v) =>
  typeof v === 'string' && v.trim() && !Object.hasOwn(Object.prototype, v);
function check(ok, field) {
  if (!ok) throw Error('Invalid ' + field + '. Nothing was imported.');
}
export function pack(data) {
  return JSON.stringify({
    format: 'budget-app',
    schema: 1,
    created: new Date().toISOString(),
    data,
  });
}

export function unpack(text) {
  const root = JSON.parse(text, (key, value) => {
    check(
      !['__proto__', 'constructor', 'prototype'].includes(key) &&
        (typeof value !== 'number' || Number.isFinite(value)),
      'field',
    );
    return value;
  });
  check(root?.format === 'budget-app' && root.schema === 1, 'backup version');
  const d = root.data;
  check(
    object(d) &&
      Number.isInteger(d.version) &&
      d.version > 0 &&
      d.version <= STORAGE_VERSION,
    'storage version',
  );
  check(
    object(d.preferences) && object(d.categories) && amount(d.budget),
    'settings',
  );
  for (const key of [
    'accounts',
    'items',
    'transfers',
    'adjustments',
    'goals',
    'subscriptions',
    'bnplPlans',
  ])
    check(Array.isArray(d[key]), key);
  for (const key of lists) {
    if (!(key in d)) continue;
    check(Array.isArray(d[key]), key);
    const ids = new Set();
    for (const row of d[key]) {
      check(
        object(row) &&
          safeName(String(row.id ?? '')) &&
          !ids.has(String(row.id)),
        key + ' ID',
      );
      ids.add(String(row.id));
      for (const field of [
        'amount',
        'opening',
        'target',
        'saved',
        'paid',
        'total',
        'totalAmount',
        'fee',
      ]) {
        if (row[field] != null) check(amount(row[field]), key + ' ' + field);
      }
      if (row.date != null) check(validDate(row.date), key + ' date');
    }
  }
  check(
    d.accounts.length &&
      d.accounts.every((a) => safeName(a.name) && amount(a.opening)),
    'accounts',
  );
  const accounts = new Set(d.accounts.map((a) => a.id));
  for (const t of d.transfers)
    check(
      t.from !== t.to &&
        accounts.has(t.from) &&
        accounts.has(t.to) &&
        amount(t.amount) &&
        t.amount > 0,
      'transfer',
    );
  for (const a of d.adjustments)
    check(accounts.has(a.accountId) && amount(a.amount), 'adjustment');
  for (const [name, c] of Object.entries(d.categories))
    check(
      safeName(name) &&
        object(c) &&
        Array.isArray(c.subcategories) &&
        c.subcategories.every((x) => typeof x === 'string'),
      'category',
    );
  for (const i of d.items) {
    check(
      ['income', 'expense'].includes(i.type) &&
        amount(i.amount) &&
        i.amount > 0 &&
        validDate(i.date) &&
        safeName(i.category),
      'transaction',
    );
    if (i.conversion)
      check(
        amount(i.conversion.originalAmount) &&
          i.conversion.conversionRate > 0 &&
          Number.isFinite(i.conversion.conversionRate),
        'exchange rate',
      );
    for (const [field, list] of [
      ['bnplPlanId', 'bnplPlans'],
      ['subscriptionId', 'subscriptions'],
      ['transferId', 'transfers'],
    ]) {
      if (i[field])
        check(
          d[list].some((x) => x.id === i[field]),
          field,
        );
    }
  }
  for (const plan of d.bnplPlans)
    check(
      Array.isArray(plan.schedule) &&
        plan.schedule.every(
          (p) =>
            amount(p.amount) && amount(p.paidAmount) && validDate(p.dueDate),
        ),
      'installments',
    );
  for (const sub of d.subscriptions)
    check(amount(sub.amount) && validDate(sub.nextBillingDate), 'subscription');
  for (const theme of d.preferences.savedThemes || [])
    check(safeName(theme.name) && normalizeCustomTheme(theme.palette), 'theme');
  for (const bill of d.bills || []) {
    delete bill.notificationId;
    delete bill.notice;
  }
  return migrateBudgetData(d);
}

// Never splice payments into another version of the same schedule.
export function mergeBackup(current, incoming) {
  const result = {
    ...current,
    categories: { ...incoming.categories, ...current.categories },
    limits: { ...incoming.limits, ...current.limits },
  };
  let skipped = 0;
  for (const key of lists) {
    if (!incoming[key]) continue;
    const existing = new Map(
      (current[key] || []).map((x) => [String(x.id), x]),
    );
    const extra = incoming[key].filter((row) => {
      const match = existing.get(String(row.id));
      if (!match) return true;
      if (
        [
          'loans',
          'bnplPlans',
          'subscriptions',
          'transfers',
          'adjustments',
          'items',
        ].includes(key) &&
        JSON.stringify(match) !== JSON.stringify(row)
      ) {
        throw Error(
          'Conflicting ' + key + ' ID. Review the backup or use Replace.',
        );
      }
      skipped++;
      return false;
    });
    result[key] = [...(current[key] || []), ...extra];
  }
  for (const key of ['favoriteMerchants', 'recentMerchants'])
    result[key] = [
      ...new Set([...(current[key] || []), ...(incoming[key] || [])]),
    ];
  return { data: migrateBudgetData(result), skipped };
}

export const columns = [
  'date',
  'amount',
  'currency',
  'account',
  'type',
  'category',
  'merchant',
  'paymentMethod',
  'note',
  'id',
  'originalAmount',
  'originalCurrency',
  'conversionRate',
];
const required = ['date', 'amount', 'type', 'category'];
function quote(value) {
  const s = String(value ?? '');
  return (
    '"' + (/^[\s]*[=+@-]/.test(s) ? "'" : '') + s.replaceAll('"', '""') + '"'
  );
}
export function toCSV(d) {
  return [
    columns.join(','),
    ...d.items.map((i) => {
      const fields = {
        ...i,
        ...i.conversion,
        currency: 'LKR',
        account: d.accounts.find((a) => a.id === i.accountId)?.name || 'legacy',
      };
      return columns.map((k) => quote(fields[k])).join(',');
    }),
  ].join('\r\n');
}
export function parseCSV(text) {
  const rows = [];
  let row = [],
    cell = '',
    quoted = false,
    closed = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
        continue;
      }
      check(quoted || (!cell && !closed), 'CSV quote');
      closed = quoted;
      quoted = !quoted;
    } else if (!quoted && [',', '\r', '\n'].includes(ch)) {
      row.push(cell);
      cell = '';
      closed = false;
      if (ch !== ',') {
        if (row.length > 1 || row[0]) rows.push(row);
        row = [];
      }
    } else {
      check(!closed, 'CSV quote');
      cell += ch;
    }
  }
  check(!quoted, 'CSV quote');
  if (row.length || cell) rows.push([...row, cell]);
  const headers = rows.shift()?.map((x) => x.trim());
  check(
    headers?.length &&
      rows.length &&
      rows.every((r) => r.length === headers.length),
    'CSV columns',
  );
  const mapping = Object.fromEntries(
    columns.map((k) => [
      k,
      headers.findIndex((h) => h.toLowerCase() === k.toLowerCase()),
    ]),
  );
  return { headers, rows, mapping };
}
export function importCSV(d, { rows, mapping }) {
  check(
    required.every((k) => mapping[k] >= 0) &&
      new Set(required.map((k) => mapping[k])).size === required.length,
    'required columns',
  );
  const signature = (i) =>
    JSON.stringify([
      new Date(i.date).getTime(),
      i.amount,
      i.accountId,
      i.type,
      i.category,
      i.merchant || '',
      i.paymentMethod || '',
      i.note || '',
    ]);
  const seen = new Set(d.items.map(signature)),
    ids = new Set(d.items.map((i) => String(i.id)));
  const categories = { ...d.categories },
    items = [];
  let skipped = 0,
    unassigned = 0;
  for (const [index, row] of rows.entries()) {
    const field = (k) => (row[mapping[k]] || '').trim();
    const raw = field('date'),
      day = raw.slice(0, 10);
    const date = raw.length === 10 ? raw + 'T00:00:00+05:30' : raw;
    const value = Number(field('amount')),
      type = field('type').toLowerCase();
    const category = field('category');
    check(
      /^\d{4}-\d\d-\d\d$/.test(day) &&
        validDate(day) &&
        new Date(day).toISOString().startsWith(day) &&
        validDate(date) &&
        /(Z|[+-]\d\d:\d\d)$/i.test(date) &&
        amount(value) &&
        value > 0 &&
        Math.abs(value * 100 - Math.round(value * 100)) < 1e-6 &&
        ['income', 'expense'].includes(type) &&
        safeName(category) &&
        (!field('currency') || field('currency').toUpperCase() === 'LKR'),
      'CSV row ' + (index + 2) + ' (use LKR and ISO dates)',
    );
    const account = d.accounts.find((a) =>
      [a.name, a.id].includes(field('account')),
    );
    const id = field('id') || 'csv-' + Date.now() + '-' + index;
    const item = {
      id,
      type,
      date: new Date(date).toISOString(),
      category,
      accountId: account?.id || 'legacy',
      amount: value,
      note: field('note'),
      merchant: field('merchant'),
      paymentMethod: field('paymentMethod'),
    };
    if (field('originalAmount')) {
      const originalAmount = Number(field('originalAmount')),
        conversionRate = Number(field('conversionRate'));
      check(
        amount(originalAmount) &&
          Number.isFinite(conversionRate) &&
          conversionRate > 0 &&
          field('originalCurrency'),
        'original currency',
      );
      item.conversion = {
        originalAmount,
        originalCurrency: field('originalCurrency'),
        conversionRate,
      };
    }
    if (ids.has(id) || seen.has(signature(item))) {
      skipped++;
      continue;
    }
    if (!account) unassigned++;
    if (type === 'expense' && !Object.hasOwn(categories, category))
      categories[category] = {
        name: category,
        icon: '•',
        color: '#547899',
        subcategories: [],
        budget: 0,
      };
    items.push(item);
    ids.add(id);
    seen.add(signature(item));
  }
  return {
    data: migrateBudgetData({
      ...d,
      categories,
      items: [...items, ...d.items],
    }),
    skipped,
    unassigned,
    count: items.length,
  };
}
