import { dayKey, advanceDay } from './planDates.js';
export function moveMonth(month, step) {
  return advanceDay(month + '-01', { frequency: 'Monthly' }, step).slice(0, 7);
}
export function monthTitle(month) {
  return new Date(month + '-01').toLocaleDateString('en-LK', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  });
}
export function calendarMonth(items, month, account = 'all', type = 'all') {
  const start = month + '-01';
  const next = moveMonth(month, 1) + '-01';
  const days = Array.from(
    { length: (Date.parse(next) - Date.parse(start)) / 86400000 },
    (_, i) => ({
      key: month + '-' + String(i + 1).padStart(2, '0'),
      items: [],
      expense: 0,
      income: 0,
    }),
  );
  let income = 0,
    expense = 0;
  for (const item of items) {
    if (
      (account !== 'all' && account !== item.accountId) ||
      (type !== 'all' && item.type !== type)
    )
      continue;
    if (item.type !== 'income' && item.type !== 'expense') continue;
    const key = dayKey(item.date);
    if (key < start || key >= next) continue;
    const row = days[Number(key.slice(-2)) - 1];
    const cents = Math.round(item.amount * 100);
    row.items.push(item);
    row[item.type] += cents;
    if (item.type === 'income') income += cents;
    else expense += cents;
  }
  return {
    month,
    offset: (new Date(start).getUTCDay() + 6) % 7,
    days: days.map((row) => ({
      ...row,
      income: row.income / 100,
      expense: row.expense / 100,
    })),
    income: income / 100,
    expense: expense / 100,
    net: (income - expense) / 100,
  };
}
