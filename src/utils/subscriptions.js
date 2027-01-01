export function toLkrAmount(amount, currency = 'LKR', rates = { LKR: 1 }) {
  const rate = currency === 'LKR' ? 1 : Number(rates[currency]);
  const value = Number(amount);
  if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(value) || value < 0) {
    throw new RangeError(`A valid LKR exchange rate and amount are required for ${currency}.`);
  }
  return Math.round(value * rate * 100) / 100;
}

export function monthlyEquivalentLkr(sub, rates = { LKR: 1 }) {
  if (sub.status !== 'active') return 0;
  const lkr = toLkrAmount(sub.amount, sub.currency, rates);
  switch (sub.cycle) {
    case 'weekly':
      return (lkr * 52) / 12;
    case 'quarterly':
      return lkr / 3;
    case 'yearly':
      return lkr / 12;
    case 'custom': {
      const days = Math.max(1, Number(sub.customDays || 30));
      return (lkr * 30.4375) / days;
    }
    case 'monthly':
    default:
      return lkr;
  }
}

export function getSubscriptionProjections(subscriptions = [], rates = { LKR: 1 }) {
  let monthly = 0;
  let unpricedCount = 0;
  for (const sub of subscriptions) {
    if (sub.status !== 'active') continue;
    try {
      monthly += monthlyEquivalentLkr(sub, rates);
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      unpricedCount += 1;
    }
  }
  return {
    monthly: Math.round(monthly * 100) / 100,
    annual: Math.round(monthly * 12 * 100) / 100,
    activeCount: subscriptions.filter(s => s.status === 'active').length,
    unpricedCount,
  };
}

export function advanceBillingDate(dateIso, cycle, customDays = 30) {
  const d = new Date(dateIso);
  if (!Number.isFinite(d.getTime())) throw new RangeError('A valid billing date is required.');
  if (cycle === 'weekly') d.setDate(d.getDate() + 7);
  else if (cycle === 'quarterly') advanceMonths(d, 3);
  else if (cycle === 'yearly') advanceMonths(d, 12);
  else if (cycle === 'custom') d.setDate(d.getDate() + Math.max(1, Number(customDays || 30)));
  else advanceMonths(d, 1);
  return d.toISOString();
}

function advanceMonths(date, months) {
  const day = date.getDate();
  date.setDate(1);
  date.setMonth(date.getMonth() + months);
  const finalDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  date.setDate(Math.min(day, finalDay));
}

export function generateDueSubscriptionTransactions(
  subscriptions = [],
  existingItems = [],
  now = new Date(),
  rates = { LKR: 1 }
) {
  const addedItems = [];
  const existingKeys = new Set(
    existingItems.filter(i => i.subscriptionKey).map(i => i.subscriptionKey)
  );

  const updatedSubscriptions = subscriptions.map(sub => {
    if (sub.status !== 'active' || !sub.nextBillingDate) return sub;
    let nextDate = new Date(sub.nextBillingDate);
    let currentSub = { ...sub };

    while (nextDate <= now) {
      const cycleKey = `${sub.id}|${nextDate.toISOString().slice(0, 10)}`;
      if (!existingKeys.has(cycleKey)) {
        existingKeys.add(cycleKey);
        addedItems.push({
          id: `sub-${sub.id}-${nextDate.getTime()}`,
          type: 'expense',
          category: 'Subscriptions',
          subcategory: sub.group || 'Streaming',
          merchant: sub.name,
          amount: toLkrAmount(sub.amount, sub.currency, rates),
          note: `${sub.name} (${sub.cycle})`,
          date: nextDate.toISOString(),
          subscriptionKey: cycleKey,
        });
      }
      const advanced = advanceBillingDate(nextDate.toISOString(), sub.cycle, sub.customDays);
      nextDate = new Date(advanced);
      currentSub = { ...currentSub, nextBillingDate: advanced };
    }
    return currentSub;
  });

  return { addedItems, updatedSubscriptions };
}
