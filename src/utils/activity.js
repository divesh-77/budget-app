export const periods = ['7D', '30D', '3M', '6M', 'YTD'];
// Asia/Colombo uses UTC+05:30 throughout the year. Use UTC calendar arithmetic
// on the shifted date so the device's own DST and timezone never affect buckets.
const offsetMs = 330 * 60000;
const dayMs = 86400000;
export function activity(items, period, today = new Date()) {
  const daily = period.endsWith('D');
  const local = new Date(today.getTime() + offsetMs);
  const count =
    period === 'YTD' ? local.getUTCMonth() + 1 : parseInt(period, 10);
  const start = (month, day) =>
    new Date(Date.UTC(local.getUTCFullYear(), month, day) - offsetMs);
  const points = Array.from({ length: count }, (_, i) => {
    const offset = count - 1 - i;
    const date = start(
      local.getUTCMonth() - (daily ? 0 : offset),
      daily ? local.getUTCDate() - offset : 1,
    );
    return {
      date,
      label: date.toLocaleDateString(
        'en-LK',
        daily
          ? { timeZone: 'Asia/Colombo', month: 'short', day: 'numeric' }
          : { timeZone: 'Asia/Colombo', month: 'short', year: 'numeric' },
      ),
      income: 0,
      expense: 0,
    };
  });
  const end = start(local.getUTCMonth(), local.getUTCDate() + 1);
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

// Compare immediately adjacent windows with exactly the same number of days.
export function precedingTotal(items, series, start, today = new Date()) {
  const end =
    Math.floor((today.getTime() + offsetMs) / dayMs + 1) * dayMs - offsetMs;
  const before = 2 * start.getTime() - end;
  return (
    items.reduce((sum, item) => {
      const date = Date.parse(item.date);
      return item.type === series && date >= before && date < start.getTime()
        ? sum + Math.round(item.amount * 100)
        : sum;
    }, 0) / 100
  );
}
export function pointIndex(x, width, count) {
  const fraction = (x - 6) / Math.max(1, width - 12);
  return Math.round(Math.max(0, Math.min(1, fraction)) * (count - 1));
}

export function linePath(values, width) {
  'worklet';
  const step = (width - 12) / Math.max(1, values.length - 1);
  const y = (value) => 126 - value * 114;
  if (values.length === 1) return 'M6 ' + y(values[0]) + ' H' + (width - 6);
  let d = 'M6 ' + y(values[0]);
  for (let i = 1; i < values.length; i++) {
    const mid = 6 + step * (i - 0.5);
    d +=
      ' C' +
      mid +
      ' ' +
      y(values[i - 1]) +
      ' ' +
      mid +
      ' ' +
      y(values[i]) +
      ' ' +
      (6 + step * i) +
      ' ' +
      y(values[i]);
  }
  return d;
}

// Only interpolate normalized heights. The last slot holds a currency amount.
export function resizeActivityFrame(frame, pointCount) {
  const last = frame.length - 2;
  const heights = Array.from({ length: pointCount }, (_, i) => {
    const position = (i * last) / Math.max(1, pointCount - 1);
    const left = Math.floor(position);
    return (
      frame[left] +
      (frame[Math.ceil(position)] - frame[left]) * (position - left)
    );
  });
  return [...heights, frame.at(-1)];
}
