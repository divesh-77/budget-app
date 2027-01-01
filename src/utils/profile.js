import { CURRENCY } from '../constants/budget';
import { fromBaseCurrency, toBaseCurrency } from './financial';

export function buildProfileChange(draft, data) {
  const age = draft.age.trim();
  const payday = draft.payday.trim();
  const budget = draft.budget.trim();
  const income = draft.income.trim();
  const savings = draft.savings.trim();
  const salaryDate = draft.salaryDate.trim();
  const preferences = data.preferences || {};

  if (age && (!/^\d+$/.test(age) || +age < 1 || +age > 120))
    throw new Error('Enter an age from 1 to 120 or leave it blank.');
  if (payday && (!/^\d+$/.test(payday) || +payday < 1 || +payday > 31))
    throw new Error('Payday must be a day from 1 to 31.');
  if (budget && (!/^\d+(\.\d{1,2})?$/.test(budget) || +budget > Number.MAX_SAFE_INTEGER / 100))
    throw new Error('Enter a positive budget or zero, with up to two decimal places.');
  for (const [label, value] of [['Monthly income', income], ['Savings target', savings]]) {
    if (value && (!/^\d+(\.\d{1,2})?$/.test(value) || +value > Number.MAX_SAFE_INTEGER / 100))
      throw new Error(`Enter a positive ${label.toLowerCase()} or leave it blank, with up to two decimal places.`);
  }
  if (salaryDate && (!/^\d+$/.test(salaryDate) || +salaryDate < 1 || +salaryDate > 31))
    throw new Error('Salary date must be a day from 1 to 31.');

  const change = {
    profile: {
      name: draft.name.trim(),
      username: draft.username.trim().replace(/^@+/, '').trim(),
      age,
      color: draft.color,
      pictureUri: draft.pictureUri || null,
      occupation: draft.occupation.trim(),
      income: income ? toBaseCurrency(Number(income), preferences) : null,
      savings: savings ? toBaseCurrency(Number(savings), preferences) : null,
      salaryDate: salaryDate ? Number(salaryDate) : null,
      currency: CURRENCY.code,
    },
  };
  const currentBudget = Math.round(
    fromBaseCurrency(data.budget || 0, preferences.defaultCurrency, preferences.exchangeRates) * 100
  ) / 100;
  if (Number(budget || 0) !== currentBudget) {
    change.budget = toBaseCurrency(Number(budget || 0), preferences);
  }
  if (payday !== String(data.payday || '')) change.payday = Number(payday);
  return change;
}
