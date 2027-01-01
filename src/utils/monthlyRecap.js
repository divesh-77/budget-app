import { dayKey } from './planDates.js';

function getMonthKeyFromDate(dateValue) {
  const ts = dateValue instanceof Date ? dateValue.getTime() : Date.parse(dateValue);
  if (!Number.isFinite(ts)) return '';
  return dayKey(ts).slice(0, 7);
}

export function getPreviousMonthKey(monthKey) {
  const [yearStr, monthStr] = String(monthKey || '').split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!Number.isFinite(year) || !Number.isFinite(month) || month < 1 || month > 12) {
    return '';
  }
  const prevYear = month === 1 ? year - 1 : year;
  const prevMonth = month === 1 ? 12 : month - 1;
  return `${prevYear}-${String(prevMonth).padStart(2, '0')}`;
}

export function buildMonthlyRecap(data = {}, monthKey) {
  const targetMonth = monthKey || getMonthKeyFromDate(new Date());
  const prevMonth = getPreviousMonthKey(targetMonth);
  const items = Array.isArray(data.items) ? data.items : [];
  const limits = data.limits && typeof data.limits === 'object' ? data.limits : {};
  const goals = Array.isArray(data.goals) ? data.goals : [];

  let totalIncome = 0;
  let totalExpenses = 0;
  let prevIncome = 0;
  let prevExpenses = 0;
  let subscriptionSpending = 0;
  let bnplPayments = 0;
  let transportSpending = 0;
  let largestExpense = null;

  const categoryTotals = new Map();
  const merchantStats = new Map();

  for (const item of items) {
    if (!item || item.isTransfer || item.transferId) continue;
    if (item.loanId && item.loanMovement === 'principal') continue;
    const itemMonth = getMonthKeyFromDate(item.date);
    const amount = Number(item.amount) || 0;
    if (amount <= 0) continue;

    if (itemMonth === prevMonth) {
      if (item.type === 'income') prevIncome += amount;
      else if (item.type === 'expense') prevExpenses += amount;
      continue;
    }

    if (itemMonth !== targetMonth) continue;

    if (item.type === 'income') {
      totalIncome += amount;
      continue;
    }
    if (item.type !== 'expense') continue;

    totalExpenses += amount;
    const cat = item.category || 'Other';
    categoryTotals.set(cat, (categoryTotals.get(cat) || 0) + amount);

    if (item.merchant) {
      const prev = merchantStats.get(item.merchant) || { name: item.merchant, count: 0, amount: 0 };
      prev.count += 1;
      prev.amount += amount;
      merchantStats.set(item.merchant, prev);
    }

    if (!largestExpense || amount > largestExpense.amount) {
      largestExpense = {
        id: item.id,
        name: item.merchant || item.note || cat,
        amount,
        category: cat,
        date: item.date,
      };
    }

    if (item.subscriptionId || cat === 'Subscriptions') {
      subscriptionSpending += amount;
    }
    if (item.bnplPlanId || cat === 'BNPL') {
      bnplPayments += amount;
    }
    if (cat === 'Transport') {
      transportSpending += amount;
    }
  }

  let biggestCategory = null;
  for (const [name, amount] of categoryTotals.entries()) {
    if (!biggestCategory || amount > biggestCategory.amount) {
      biggestCategory = { name, amount };
    }
  }

  let mostUsedMerchant = null;
  for (const entry of merchantStats.values()) {
    if (
      !mostUsedMerchant ||
      entry.count > mostUsedMerchant.count ||
      (entry.count === mostUsedMerchant.count && entry.amount > mostUsedMerchant.amount)
    ) {
      mostUsedMerchant = entry;
    }
  }

  let totalLimit = 0;
  let limitedSpent = 0;
  for (const [cat, limitVal] of Object.entries(limits)) {
    const limit = Number(limitVal) || 0;
    if (limit > 0) {
      totalLimit += limit;
      limitedSpent += categoryTotals.get(cat) || 0;
    }
  }

  let totalTarget = 0;
  let totalSaved = 0;
  for (const goal of goals) {
    const target = Number(goal?.target) || 0;
    const saved = Number(goal?.saved) || 0;
    if (target > 0) {
      totalTarget += target;
      totalSaved += Math.min(saved, target);
    }
  }

  return {
    monthKey: targetMonth,
    totalIncome,
    totalExpenses,
    netCashFlow: totalIncome - totalExpenses,
    biggestCategory,
    mostUsedMerchant,
    largestExpense,
    subscriptionSpending,
    bnplPayments,
    transportSpending,
    budgetUtilization: {
      totalLimit,
      totalSpent: limitedSpent,
      percentage: totalLimit > 0 ? Math.round((limitedSpent / totalLimit) * 100) : 0,
    },
    previousMonth: {
      monthKey: prevMonth,
      totalIncome: prevIncome,
      totalExpenses: prevExpenses,
      expenseDelta: totalExpenses - prevExpenses,
      incomeDelta: totalIncome - prevIncome,
    },
    savingsGoalProgress: {
      totalTarget,
      totalSaved,
      percentage: totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0,
      count: goals.length,
    },
  };
}
