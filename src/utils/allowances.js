import {
  advanceDay,
  dayKey,
  daysBetween,
  normalizeSchedule,
  positiveLkr,
  activeAccount,
} from './planDates.js';
import { sumAmounts } from './financial.js';
export function saveAllowance(data, draft) {
  const rows = data.allowances || [];
  const old = rows.find((x) => x.id === draft.id);
  const plan = normalizeSchedule(data, draft, old);
  plan.budget = draft.budget ? positiveLkr(draft.budget) : null;
  return {
    ...data,
    allowances: [plan, ...rows.filter((x) => x.id !== plan.id)],
  };
}
export function receiveAllowance(data, id, expected, now = new Date()) {
  const a = data.allowances?.find((x) => x.id === id);
  if (!a || a.next !== expected) return data;
  activeAccount(data, a.accountId);
  const occurrenceKey = 'allowance-' + id + '-' + expected;
  if (
    data.items.some(
      (i) => i.occurrenceKey === occurrenceKey || i.id === occurrenceKey,
    )
  )
    throw Error('Already received. Update the expected date.');
  const today = dayKey(now);
  const item = {
    id: occurrenceKey,
    occurrenceKey,
    allowanceId: id,
    date: now.toISOString(),
    accountId: a.accountId,
    amount: positiveLkr(a.amount),
    category: 'Income',
    type: 'income',
    note: a.name,
  };
  // The next expected date follows the scheduled day, even if received late.
  let next = advanceDay(expected, a);
  if (next <= today) next = advanceDay(today, a);
  return {
    ...data,
    items: [item, ...data.items],
    allowances: data.allowances.map((x) =>
      x.id === id ? { ...a, next, start: today } : x,
    ),
  };
}
export function allowanceSummary(data, a, today = dayKey()) {
  const start = a.start || advanceDay(a.next, a, -1);
  const items = data.items.filter((i) => {
    const day = dayKey(i.date);
    return day >= start && day <= today;
  });
  const received = sumAmounts(
    items.filter((i) => i.allowanceId === a.id && i.type === 'income'),
  );
  const spent = sumAmounts(
    items.filter((i) => i.type === 'expense' && i.accountId === a.accountId),
  );
  const days = daysBetween(today, a.next);
  return {
    start,
    received,
    spent,
    remaining: Math.round((received - spent) * 100) / 100,
    days,
    guide:
      a.budget && days > 0
        ? Math.max(0, Math.floor(((a.budget - spent) * 100) / days) / 100)
        : null,
  };
}
