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

export function pointIndex(x,width,count) {
  const fraction = (x-6)/Math.max(1,width-12);
  return Math.round(Math.max(0,Math.min(1,fraction))*(count-1));
}

export function linePath(values,width) {
  const step=(width-12)/Math.max(1,values.length-1);
  const y=value=>126-value*114;
  if(values.length===1)return 'M6 '+y(values[0])+' H'+(width-6);
  let d='M6 '+y(values[0]);
  for(let i=1;i<values.length;i++){
    const mid=6+step*(i-.5);
    d+=' C'+mid+' '+y(values[i-1])+' '+mid+' '+y(values[i])+' '+(6+step*i)+' '+y(values[i]);
  }
  return d;
}

// Only interpolate normalized heights. The last slot holds a currency amount.
export function resizeActivityFrame(frame, pointCount) {
  const last = frame.length - 2;
  const heights = Array.from({ length: pointCount }, (_, i) => {
    const position = (i * last) / Math.max(1, pointCount - 1);
    const left = Math.floor(position);
    return frame[left] + (frame[Math.ceil(position)] - frame[left]) * (position - left);
  });
  return [...heights, frame.at(-1)];
}
