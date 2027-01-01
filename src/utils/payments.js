import { advanceBillingDate } from './subscriptions.js';
import { localClock } from './colombo.js';

const cents = (value) => Math.round(value * 100);
const total = (rows) => rows.reduce((sum, row) => sum + cents(row.amount), 0);
const linked = (items, id) =>
  items.filter((i) => i.bnplPlanId === id && !i.downPayment);

// Reapply linked payments oldest first. Amounts paid before linkage was
// introduced remain opening credits; never guess links from merchant names.
function replayPlan(data, plan, items, changed) {
  const credits =
    plan.schedule.reduce((sum, row) => sum + cents(row.paidAmount), 0) -
    total(linked(data.items, plan.id));
  const down = changed.downPayment
    ? items.find((i) => i.bnplPlanId === plan.id && i.downPayment)?.amount || 0
    : plan.downPayment || 0;
  const financed =
    total(plan.schedule) + cents(plan.downPayment || 0) - cents(down);
  const payments = linked(items, plan.id);
  if (
    credits < 0 ||
    total(payments) + credits > financed ||
    down > plan.totalAmount
  )
    throw new RangeError('Payment exceeds the amount still owed.');
  const count = plan.schedule.length;
  const base = Math.floor(financed / count);
  const schedule = plan.schedule.map((row, i) => ({
    ...row,
    id: row.id || plan.id + ':' + row.index,
    paidAmount: 0,
    amount: changed.downPayment
      ? (base + (i === count - 1 ? financed % count : 0)) / 100
      : row.amount,
  }));
  function allocate(remaining) {
    const allocations = [];
    for (const row of schedule) {
      if (!remaining) break;
      const part = Math.min(
        remaining,
        cents(row.amount) - cents(row.paidAmount),
      );
      if (part > 0) {
        row.paidAmount = (cents(row.paidAmount) + part) / 100;
        remaining -= part;
        allocations.push({ installmentId: row.id, amount: part / 100 });
      }
    }
    return allocations;
  }
  allocate(credits);
  const updates = new Map();
  for (const p of payments.reverse())
    updates.set(p.id, allocate(cents(p.amount)));
  for (const row of schedule)
    row.status =
      row.paidAmount >= row.amount
        ? 'paid'
        : row.paidAmount
          ? 'partial'
          : 'pending';
  const next = {
    ...plan,
    schedule,
    downPayment: down,
    installmentAmount: base / 100,
    status: schedule.every((row) => row.status === 'paid')
      ? 'completed'
      : 'active',
  };
  return {
    ...data,
    items: items.map((i) =>
      updates.has(i.id) ? { ...i, allocations: updates.get(i.id) } : i,
    ),
    bnplPlans: data.bnplPlans.map((p) => (p === plan ? next : p)),
  };
}

export function subscriptionDue(sub, key, items, fallback) {
  const entries = items.filter((i) => i.subscriptionPaymentKey === key);
  const expected =
    sub.billingAmounts?.[key] ?? entries[0]?.billingAmount ?? fallback;
  return (cents(expected) - total(entries)) / 100;
}

// Apply an insert, edit, deletion or Undo to the ledger and its schedule in
// one provider change. A gap in older bills is filled before future periods.
export function replaceLedgerItems(data, items, changed) {
  const updated = items.find((i) => i.id === changed.id);
  if (
    (changed.bnplPlanId || changed.subscriptionPaymentKey) &&
    updated &&
    updated.type !== 'expense'
  )
    throw new RangeError('A commitment payment must remain an expense.');
  if (changed.bnplPlanId) {
    const plan = data.bnplPlans.find((p) => p.id === changed.bnplPlanId);
    if (plan) return replayPlan(data, plan, items, changed);
  }
  const key = changed.subscriptionPaymentKey;
  if (!key) return { ...data, items };
  const [id, date] = key.split('|');
  const sub = data.subscriptions.find((s) => s.id === id);
  if (!sub) return { ...data, items };
  const initial =
    sub.billingAmounts?.[key] ?? changed.billingAmount ?? changed.amount;
  const billingDay = sub.billingDay || localClock(date).getUTCDate();
  const next = {
    ...sub,
    billingDay,
    billingAmounts: { ...sub.billingAmounts, [key]: initial },
  };
  if (subscriptionDue(next, key, items, initial) < 0)
    throw new RangeError('Payment exceeds this bill.');
  let due =
    !sub.nextBillingDate || date < sub.nextBillingDate
      ? date
      : sub.nextBillingDate;
  for (let n = 0; n <= items.length; n++) {
    const period = id + '|' + due;
    const entry = items.find((i) => i.subscriptionPaymentKey === period);
    if (!entry || subscriptionDue(next, period, items, entry.amount) > 0) break;
    due = advanceBillingDate(due, sub.cycle, sub.customDays, billingDay);
  }
  next.nextBillingDate = due;
  return {
    ...data,
    items,
    subscriptions: data.subscriptions.map((s) => (s === sub ? next : s)),
  };
}

export function postPayment(
  data,
  transaction,
  { planId, subscriptionId, billingDateIso },
) {
  if (
    !data.accounts.some((a) => a.id === transaction.accountId && !a.archived) ||
    !transaction.id ||
    data.items.some((i) => i.id === transaction.id) ||
    !Number.isSafeInteger(cents(transaction.amount)) ||
    cents(transaction.amount) <= 0 ||
    transaction.type !== 'expense'
  )
    return data;
  let payment;
  if (planId) {
    const plan = data.bnplPlans.find((p) => p.id === planId);
    if (
      !plan ||
      cents(transaction.amount) >
        plan.schedule.reduce(
          (sum, i) => sum + cents(i.amount) - cents(i.paidAmount),
          0,
        )
    )
      return data;
    payment = { ...transaction, bnplPlanId: planId };
  } else {
    const sub = data.subscriptions.find((s) => s.id === subscriptionId);
    const key = subscriptionId + '|' + billingDateIso;
    if (
      sub?.status !== 'active' ||
      !billingDateIso ||
      transaction.subscriptionPaymentKey !== key ||
      (sub.nextBillingDate &&
        new Date(sub.nextBillingDate).toISOString() !== billingDateIso)
    )
      return data;
    const billingAmount =
      sub.billingAmounts?.[key] ??
      transaction.billingAmount ??
      transaction.amount;
    if (
      cents(transaction.amount) >
      cents(subscriptionDue(sub, key, data.items, billingAmount))
    )
      return data;
    payment = { ...transaction, subscriptionId, billingAmount };
  }
  return replaceLedgerItems(data, [payment, ...data.items], payment);
}

// Earlier versions wrote no plan IDs. Restrict recovery to generated records
// uniquely matched by purchase, provider, merchant and exact schedule totals.
export function linkLegacyPayments(data) {
  const plans = data.bnplPlans;
  const candidates = new Map();
  for (const item of data.items) {
    if (
      item.bnplPlanId ||
      item.type !== 'expense' ||
      !/^bnpl-(payment|down)-/.test(item.id)
    )
      continue;
    const matches = plans.filter(
      (p) =>
        p.provider === item.subcategory &&
        (p.merchant || p.provider) === item.merchant &&
        Date.parse(p.purchaseDate) <= Date.parse(item.date),
    );
    if (matches.length !== 1) continue;
    const id = matches[0].id;
    if (!candidates.has(id)) candidates.set(id, []);
    candidates.get(id).push(item);
  }
  for (const plan of plans) {
    const entries = candidates.get(plan.id);
    if (
      !entries ||
      !plan.schedule?.length ||
      data.items.some((i) => i.bnplPlanId === plan.id)
    )
      continue;
    const down = entries.filter((i) => i.id.startsWith('bnpl-down-'));
    const regular = entries.filter((i) => !down.includes(i));
    if (
      down.length > 1 ||
      (down.length && total(down) !== cents(plan.downPayment))
    )
      continue;
    if (
      total(regular) !==
      plan.schedule.reduce((sum, r) => sum + cents(r.paidAmount), 0)
    )
      continue;
    const items = data.items.map((i) =>
      entries.includes(i)
        ? {
            ...i,
            bnplPlanId: plan.id,
            ...(down.includes(i) && { downPayment: true }),
          }
        : i,
    );
    data = replayPlan({ ...data, items }, plan, items, {});
  }
  return data;
}
