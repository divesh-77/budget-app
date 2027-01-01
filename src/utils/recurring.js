import {
  activeAccount,
  advanceDay,
  dayKey,
  normalizeSchedule,
  positiveLkr,
  validDay,
} from './planDates.js';
import { replaceLoan } from './loans.js';
export function saveTemplate(data, draft) {
  const rows = data.templates || [];
  const previous = rows.find((t) => t.id === draft.id);
  const t = normalizeSchedule(data, draft, previous);
  if (!['income', 'expense'].includes(t.type))
    throw Error('Choose a transaction type.');
  if (t.end && (!validDay(t.end) || t.end < t.next))
    throw Error('The end date cannot precede the next date.');
  if (t.type === 'income') t.category = 'Income';
  else if (!Object.hasOwn(data.categories, t.category))
    throw Error('Choose a current category.');
  if (previous?.lastProcessed && t.next <= previous.lastProcessed)
    throw Error('Choose a date after ' + previous.lastProcessed + '.');
  return { ...data, templates: [t, ...rows.filter((x) => x.id !== t.id)] };
}
export function due(t, today) {
  return !t.paused && t.next <= today && (!t.end || t.next <= t.end);
}
// Carry the processed day even after transaction deletion or a missed occurrence.
export function processOccurrence(
  data,
  id,
  expected,
  today = dayKey(),
  skip = false,
) {
  const t = data.templates?.find((x) => x.id === id);
  if (!t || t.next !== expected || !due(t, today)) return data;
  const next = advanceDay(t.next, t);
  if (next <= t.next) throw Error('Invalid next date.');
  const updated = { ...t, next, lastProcessed: t.next };
  const templates = data.templates.map((row) =>
    row.id === id ? updated : row,
  );
  const occurrenceKey = 'recurring-' + id + '-' + t.next;
  if (
    skip ||
    t.lastProcessed >= t.next ||
    data.items.some(
      (i) => i.occurrenceKey === occurrenceKey || i.id === occurrenceKey,
    )
  )
    return { ...data, templates };
  activeAccount(data, t.accountId);
  if (t.type === 'expense' && !Object.hasOwn(data.categories, t.category))
    throw Error('Update the category to resume.');
  const item = {
    id: occurrenceKey,
    templateId: id,
    occurrenceKey,
    accountId: t.accountId,
    category: t.type === 'income' ? 'Income' : t.category,
    type: t.type,
    amount: positiveLkr(t.amount),
    note: t.name,
    merchant: t.merchant || null,
    paymentMethod: t.paymentMethod,
    date: t.next + 'T00:00:00+05:30',
  };
  return { ...data, items: [item, ...data.items], templates };
}
export function postAutomatic(data, today = dayKey()) {
  let result = data;
  for (const original of data.templates || []) {
    if (original.auto !== true) continue;
    let t = original;
    // Unusually large catch-ups require manual date review.
    if (!due(t, today)) continue;
    try {
      for (let i = 0; i < 90 && due(t, today); i++) {
        result = processOccurrence(result, t.id, t.next, today);
        t = result.templates.find((x) => x.id === original.id);
      }
      if (due(t, today)) throw Error('Review the remaining missed dates.');
    } catch (error) {
      result = {
        ...result,
        templates: result.templates.map((x) =>
          x.id === t.id ? { ...x, paused: true, reason: error.message } : x,
        ),
      };
    }
  }
  return result;
}
export function validatePlans(data) {
  const accounts = new Set(data.accounts.map((a) => a.id));
  const ids = new Set();
  const restored = {
    ...data,
    accounts: data.accounts.map((a) => ({ ...a, archived: false })),
  };
  for (const key of ['templates', 'allowances', 'loans']) {
    const rows = data[key] === undefined ? [] : data[key];
    if (!Array.isArray(rows)) throw Error('Invalid ' + key);
    for (const row of rows) {
      if (
        typeof row?.id !== 'string' ||
        !row.id ||
        ids.has(row.id) ||
        !accounts.has(row.accountId) ||
        !row.name?.trim()
      )
        throw Error('Invalid plan reference.');
      ids.add(row.id);
      for (const flag of ['reminder', 'auto', 'paused'])
        if (row[flag] !== undefined && typeof row[flag] !== 'boolean')
          throw Error('Invalid plan settings.');
      if (key === 'loans') {
        const rebuilt = replaceLoan(restored, row, row);
        if (row.payments.some((p) => !accounts.has(p.accountId)))
          throw Error('Invalid repayment account.');
        const entries = (d) =>
          d.adjustments
            .filter((a) => a.loanId === row.id)
            .map((a) =>
              JSON.stringify([
                a.id,
                a.loanPaymentId,
                a.accountId,
                a.date,
                a.amount,
              ]),
            )
            .sort();
        if (JSON.stringify(entries(data)) !== JSON.stringify(entries(rebuilt)))
          throw Error('Loan movements do not match.');
      } else {
        normalizeSchedule(restored, row, row);
        if (!Number.isInteger(row.anchor) || row.anchor < 1 || row.anchor > 31)
          throw Error('Invalid plan anchor.');
        if (key === 'templates') {
          if (
            !['income', 'expense'].includes(row.type) ||
            (row.type === 'expense' &&
              !Object.hasOwn(data.categories, row.category)) ||
            (row.end && !validDay(row.end)) ||
            (row.lastProcessed &&
              (!validDay(row.lastProcessed) || row.lastProcessed >= row.next))
          )
            throw Error('Invalid recurring template.');
        } else {
          if (row.budget != null) positiveLkr(row.budget);
          if (row.start && !validDay(row.start))
            throw Error('Invalid allowance start.');
        }
      }
    }
  }
  if (
    data.adjustments.some(
      (a) => a.loanId && !data.loans?.some((l) => l.id === a.loanId),
    )
  )
    throw Error('Orphaned loan movement.');
  return data;
}
