export const titles = {
  quote: 'Daily money quote',
  balance: 'Total recorded balance',
  monthly: 'Monthly income and expenses',
  budget: 'Monthly budget',
  activity: 'Financial Activity Chart',
  accounts: 'Individual accounts',
  favorites: 'Quick entries',
  recent: 'Recent transactions',
  bills: 'Upcoming bills',
  subscriptions: 'Subscriptions',
  bnpl: 'BNPL commitments',
  goals: 'Savings goals',
  payday: 'Payday',
  allowance: 'Allowance overview',
  calendar: 'Today’s spending calendar',
};
const ids = Object.keys(titles);
export function homeLayout(saved) {
  const valid = (id) => ids.includes(id);
  const order = Array.isArray(saved?.order) ? saved.order.filter(valid) : [];
  const hidden = Array.isArray(saved?.hidden) ? saved.hidden.filter(valid) : [];
  for (const id of ['allowance','calendar']) if (!order.includes(id)) hidden.push(id);
  return {
    version: 1,
    order: [...new Set([...order, ...ids])],
    hidden: [...new Set(hidden)],
  };
}
export function moveModule(layout, id, to) {
  const order = [...layout.order];
  const from = order.indexOf(id);
  if (from < 0 || from === to || to < 0 || to >= order.length) return layout;
  order.splice(from, 1);
  order.splice(to, 0, id);
  return { ...layout, order };
}
export function toggleModule(layout, id) {
  const hidden = layout.hidden;
  return {
    ...layout,
    hidden: hidden.includes(id)
      ? hidden.filter((k) => k !== id)
      : [...hidden, id],
  };
}
export function groups(saved) {
  const { order, hidden } = homeLayout(saved);
  const sections = [];
  for (const key of order) {
    if (hidden.includes(key)) continue;
    const prior = sections.at(-1);
    const metrics = ['balance', 'monthly', 'budget'];
    if (metrics.includes(key) && metrics.includes(prior?.[0])) prior.push(key);
    else sections.push([key]);
  }
  return sections;
}

export function upcoming(bills, now = new Date()) {
  return bills
    .map((b) => {
      const first = new Date(b.date);
      if (b.repeat === 'once' || first >= now) return { ...b, due: first };
      const yearly = b.repeat === 'yearly' || (!b.repeat && b.month);
      const date = new Date(
        now.getFullYear(),
        yearly ? b.month - 1 : now.getMonth(),
        b.day,
        first.getHours() || 0,
        first.getMinutes() || 0,
      );
      if (date < now) date.setMonth(date.getMonth() + (yearly ? 12 : 1));
      return { ...b, due: date };
    })
    .filter((b) => b.due >= now)
    .sort((a, b) => a.due - b.due);
}
