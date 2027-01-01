import { balances } from './accounts.js';
import { sumAmounts } from './financial.js';
const day = (value) =>
  new Date(new Date(value).getTime() + 19800000).toISOString().slice(0, 10);
export function widgetSnapshot(data, locked, now = new Date()) {
  if (
    locked ||
    data.preferences.amountsVisible === false ||
    !data.preferences.widgetAmounts
  )
    return { balance: '••••' };
  const today = day(now);
  const month = data.items.filter((i) =>
    day(i.date).startsWith(today.slice(0, 7)),
  );
  const expenses = month.filter((i) => i.type === 'expense');
  const spending = sumAmounts(expenses);
  const format = (n) => n.toLocaleString('en-LK', { maximumFractionDigits: 2 });
  return {
    balance: format(balances(data).combined),
    day: today.slice(5),
    spent: format(sumAmounts(expenses.filter((i) => day(i.date) === today))),
    remaining: data.budget ? format(data.budget - spending) : '',
    month:
      'Month · In ' +
      format(sumAmounts(month.filter((i) => i.type === 'income'))) +
      '   Out ' +
      format(spending),
  };
}
