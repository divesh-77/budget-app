import { DEFAULT_EXCHANGE_RATES } from '../data/subscriptions.js';

export function toLkrAmount(amount, currency = 'LKR', rates = DEFAULT_EXCHANGE_RATES) {
  const rate = rates[currency] || 1;
  return Math.round(Number(amount || 0) * rate * 100) / 100;
}

export function monthlyEquivalentLkr(sub, rates = DEFAULT_EXCHANGE_RATES) {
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

export function getSubscriptionProjections(subscriptions = [], rates = DEFAULT_EXCHANGE_RATES) {
  const monthly = subscriptions.reduce(
    (sum, sub) => sum + monthlyEquivalentLkr(sub, rates),
    0
  );
  return {
    monthly: Math.round(monthly * 100) / 100,
    annual: Math.round(monthly * 12 * 100) / 100,
    activeCount: subscriptions.filter(s => s.status === 'active').length,
  };
}

export function advanceBillingDate(dateIso, cycle, customDays = 30) {
  const d = new Date(dateIso);
  if (cycle === 'weekly') d.setDate(d.getDate() + 7);
  else if (cycle === 'quarterly') d.setMonth(d.getMonth() + 3);
  else if (cycle === 'yearly') d.setFullYear(d.getFullYear() + 1);
  else if (cycle === 'custom') d.setDate(d.getDate() + Math.max(1, Number(customDays || 30)));
  else d.setMonth(d.getMonth() + 1);
  return d.toISOString();
}

export function generateDueSubscriptionTransactions(
  subscriptions = [],
  existingItems = [],
  now = new Date(),
  rates = DEFAULT_EXCHANGE_RATES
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
