import { sumAmounts } from './financial.js';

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
  const seen = new Map();
  return items.filter(item => {
    // Transfers and scheduled payments have their own stronger identity.
    if (item.transferId || item.subscriptionPaymentKey || item.bnplPlanId || item.occurrenceKey) return false;
    const key = JSON.stringify([item.accountId,item.type,item.category,Math.round(item.amount*100),
      item.merchant?.trim().toLowerCase(),item.paymentMethod,item.note?.trim().toLowerCase()]);
    const time = Date.parse(item.date);
    if (!Number.isFinite(time)) return false;
    // Check nearby minute buckets, independent of the original sort order.
    const bucket = Math.floor(time / 60000);
    if (!seen.has(key)) seen.set(key,new Map());
    const index=seen.get(key);
    const possible = [-1,0,1].some(delta=>{
      const previous=index.get(bucket+delta);
      return previous && previous.id!==item.id && Math.abs(time-previous.time)<=60000;
    });
    index.set(bucket,{time,id:item.id});
    return possible && !item.checked;
  });
}
