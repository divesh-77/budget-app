export const BNPL_PROVIDERS = [
  { id: 'koko', name: 'Koko', defaultInstallments: 3 },
  { id: 'mintpay', name: 'Mintpay', defaultInstallments: 3 },
  { id: 'card-installment', name: 'Bank Credit Card Installment', defaultInstallments: 6 },
  { id: 'store-installment', name: 'Store Installment Plan', defaultInstallments: 6 },
  { id: 'custom', name: 'Custom BNPL Provider', defaultInstallments: 3 },
];

export function createBnplPlan({
  id = Date.now().toString(),
  merchant = '',
  provider = 'Koko',
  description = '',
  totalAmount,
  downPayment = 0,
  installmentsCount = 3,
  interestAndFees = 0,
  purchaseDate = new Date().toISOString(),
}) {
  const totalCents = Math.round(Number(totalAmount || 0) * 100);
  const downCents = Math.round(Number(downPayment || 0) * 100);
  const feeCents = Math.round(Number(interestAndFees || 0) * 100);
  const count = Math.max(1, Math.floor(Number(installmentsCount || 1)));
  const financedCents = Math.max(0, totalCents - downCents + feeCents);
  const baseCents = Math.floor(financedCents / count);
  const remainder = financedCents - baseCents * count;
  const start = new Date(purchaseDate);

  const schedule = Array.from({ length: count }, (_, index) => {
    const due = new Date(start);
    due.setDate(1);
    due.setMonth(start.getMonth() + index + 1);
    const finalDayOfMonth = new Date(due.getFullYear(), due.getMonth() + 1, 0).getDate();
    due.setDate(Math.min(start.getDate(), finalDayOfMonth));
    const amountCents = baseCents + (index === count - 1 ? remainder : 0);
    return {
      index: index + 1,
      dueDate: due.toISOString(),
      amount: amountCents / 100,
      paidAmount: 0,
      status: 'pending',
    };
  });

  return {
    id,
    merchant: merchant.trim(),
    provider,
    description: description.trim(),
    totalAmount: totalCents / 100,
    downPayment: downCents / 100,
    interestAndFees: feeCents / 100,
    installmentsCount: count,
    installmentAmount: (baseCents / 100),
    purchaseDate: start.toISOString(),
    schedule,
    status: financedCents === 0 ? 'completed' : 'active',
  };
}

export function recordBnplPayment(plan, installmentIndex, paymentAmount) {
  let remainingCents = Math.round(Number(paymentAmount || 0) * 100);
  if (remainingCents <= 0) return plan;

  const schedule = plan.schedule.map(inst => {
    if (inst.index < installmentIndex || remainingCents <= 0 || inst.status === 'paid') {
      return inst;
    }
    const owedCents = Math.round((inst.amount - inst.paidAmount) * 100);
    const applyCents = Math.min(owedCents, remainingCents);
    remainingCents -= applyCents;
    const nextPaid = Math.round((inst.paidAmount * 100 + applyCents)) / 100;
    const nextStatus = nextPaid >= inst.amount ? 'paid' : 'partial';
    return { ...inst, paidAmount: nextPaid, status: nextStatus };
  });

  const allPaid = schedule.every(inst => inst.status === 'paid');
  return { ...plan, schedule, status: allPaid ? 'completed' : 'active' };
}

export function settleBnplEarly(plan) {
  const schedule = plan.schedule.map(inst => ({
    ...inst,
    paidAmount: inst.amount,
    status: 'paid',
  }));
  return { ...plan, schedule, status: 'completed' };
}

export function getBnplSummary(plans = [], now = new Date()) {
  let outstanding = 0;
  let monthlyObligation = 0;
  const upcoming = [];

  for (const plan of plans) {
    for (const inst of plan.schedule || []) {
      const owed = Math.max(0, inst.amount - inst.paidAmount);
      if (owed <= 0) continue;
      outstanding += owed;
      const due = new Date(inst.dueDate);
      const isThisMonth =
        due.getMonth() === now.getMonth() && due.getFullYear() === now.getFullYear();
      if (isThisMonth) monthlyObligation += owed;
      upcoming.push({
        planId: plan.id,
        merchant: plan.merchant || plan.provider,
        provider: plan.provider,
        dueDate: inst.dueDate,
        amount: owed,
        overdue: due < now,
      });
    }
  }

  upcoming.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
  return {
    outstanding: Math.round(outstanding * 100) / 100,
    monthlyObligation: Math.round(monthlyObligation * 100) / 100,
    upcoming,
  };
}
