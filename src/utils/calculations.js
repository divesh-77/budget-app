import { sumAmounts } from './financial';

export function getMonthSummary(items, today = new Date()) {
  const monthItems = items.filter(item => {
    const date = new Date(item.date);
    return date.getMonth() === today.getMonth()
      && date.getFullYear() === today.getFullYear();
  });
  const income = sumAmounts(monthItems.filter(item => item.type === 'income'));
  const expenses = monthItems.filter(item => item.type === 'expense');
  const spent = sumAmounts(expenses);
  return { monthItems, expenses, income, spent };
}

export function getLastSevenDays(items, today = new Date()) {
  return [6, 5, 4, 3, 2, 1, 0].map(offset => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const dayItems = items.filter(item =>
      new Date(item.date).toDateString() === date.toDateString()
    );
    return {
      label: date.getDate(),
      in: sumAmounts(dayItems.filter(item => item.type === 'income')),
      out: sumAmounts(dayItems.filter(item => item.type === 'expense')),
    };
  });
}

export function getDuplicateTransactions(items) {
  const key = item =>
    [item.type, item.category, item.amount, new Date(item.date).toDateString()].join('|');
  return items.filter((item, index) =>
    !item.checked && items.findIndex(candidate => key(candidate) === key(item)) < index
  );
}
