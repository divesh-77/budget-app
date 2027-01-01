import { activeAccount, dayKey, positiveLkr, validDay } from './planDates.js';
export const outstanding = (loan) =>
  (Math.round(loan.amount * 100) -
    loan.payments.reduce((sum, p) => sum + Math.round(p.amount * 100), 0)) /
  100;
function datedAmount(entry, today) {
  if (!validDay(entry.date) || entry.date > today)
    throw Error('Enter a date through today.');
  return { ...entry, amount: positiveLkr(entry.amount) };
}
// Ledger adjustments are signed principal flows, never ordinary income or spending.
// Rebuild only this loan's movements so a correction is one atomic operation.
export function replaceLoan(data, expected, draft, today = dayKey()) {
  const loans = data.loans || [];
  const id = expected?.id || draft.id;
  const current = loans.find((x) => x.id === id);
  if (JSON.stringify(current ?? null) !== JSON.stringify(expected ?? null))
    throw Error('This entry has changed. Reopen it to continue.');
  const untouched = loans.filter((x) => x.id !== id);
  const adjustments = data.adjustments.filter((a) => a.loanId !== id);
  if (!draft) return { ...data, loans: untouched, adjustments };
  if (
    !id ||
    draft.id !== id ||
    !draft.name?.trim() ||
    !['Lent', 'Borrowed'].includes(draft.kind)
  )
    throw Error('Enter a person and choose a direction.');
  const loan = datedAmount(draft, today);
  if (loan.due && (!validDay(loan.due) || loan.due < loan.date))
    throw Error('Due date must be on or after the original date.');
  if (loan.reminder && !loan.due) throw Error('Set a due date for reminders.');
  if (loan.accountId !== current?.accountId)
    activeAccount(data, loan.accountId);
  const seen = new Set();
  loan.payments = loan.payments.map((p) => {
    if (!p.id || seen.has(p.id) || p.date < loan.date)
      throw Error('Check the payment date and reference.');
    seen.add(p.id);
    const old = current?.payments.find((x) => x.id === p.id);
    if (old?.accountId !== p.accountId) activeAccount(data, p.accountId);
    return datedAmount(p, today);
  });
  if (outstanding(loan) < 0)
    throw Error('Repayments exceed the original amount.');
  const sign = loan.kind === 'Lent' ? -1 : 1;
  const entries = [loan, ...loan.payments].map((row, index) => ({
    id: 'principal-' + id + (index ? '-' + row.id : ''),
    loanId: id,
    loanPaymentId: index ? row.id : null,
    accountId: row.accountId,
    date: row.date + 'T12:00:00+05:30',
    amount: row.amount * sign * (index ? -1 : 1),
  }));
  return {
    ...data,
    loans: [loan, ...untouched],
    adjustments: [...entries, ...adjustments],
  };
}
