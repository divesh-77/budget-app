export const periods = ['7D', '30D', '3M', '6M', 'YTD'];
export function activity(items, period, today = new Date()) {
  const daily = period.endsWith('D');
  const count = period === 'YTD' ? today.getMonth() + 1 : parseInt(period, 10);
  const points = Array.from({ length: count }, (_, i) => {
    const offset = count - 1 - i;
    const date = new Date(
      today.getFullYear(),
      today.getMonth() - (daily ? 0 : offset),
      daily ? today.getDate() - offset : 1,
    );
    return {
      date,
      label: date.toLocaleDateString(
        'en-LK',
        daily
          ? { month: 'short', day: 'numeric' }
          : { month: 'short', year: 'numeric' },
      ),
      income: 0,
      expense: 0,
    };
  });
  const end = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() + 1,
  );
  for (const item of items) {
    const date = new Date(item.date);
    if (
      !(date >= points[0].date && date < end) ||
      !['income', 'expense'].includes(item.type)
    )
      continue;
    const point = points.findLast((p) => date >= p.date);
    point[item.type] += Math.round(item.amount * 100);
  }
  return points.map((p) => ({
    ...p,
    income: p.income / 100,
    expense: p.expense / 100,
  }));
}
