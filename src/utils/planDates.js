import { COLOMBO_TIMEZONE } from '../constants/budget.js';
const formatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: COLOMBO_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
export function dayKey(timestamp = Date.now()) {
  if (typeof timestamp === 'string' && validDay(timestamp)) return timestamp;
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return '';
  const parts = Object.fromEntries(
    formatter.formatToParts(date).map((p) => [p.type, p.value]),
  );
  return [parts.year, parts.month, parts.day].join('-');
}
export function validDay(s) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const date = new Date(s);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === s
  );
}
export const daysBetween = (from, to) =>
  Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
export const frequencies = [
  'Daily',
  'Weekly',
  'Monthly',
  'Quarterly',
  'Yearly',
  'Custom',
];
export function advanceDay(
  date,
  { frequency, interval, anchor },
  direction = 1,
) {
  if (!validDay(date) || !frequencies.includes(frequency))
    throw Error('Choose a valid date and frequency.');
  const d = new Date(date);
  const months = { Monthly: 1, Quarterly: 3, Yearly: 12 }[frequency];
  if (months) {
    const intended = anchor || d.getUTCDate();
    d.setUTCMonth(d.getUTCMonth() + direction * months, 1);
    const last = new Date(
      Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0),
    ).getUTCDate();
    d.setUTCDate(Math.min(intended, last));
  } else {
    const days =
      frequency === 'Daily' ? 1 : frequency === 'Weekly' ? 7 : Number(interval);
    if (!Number.isInteger(days) || days < 1 || days > 3650)
      throw Error('Choose an interval from 1 to 3650 days.');
    d.setUTCDate(d.getUTCDate() + direction * days);
  }
  if (d.getUTCFullYear() > 9999 || d.getUTCFullYear() < 1000)
    throw Error('Date out of range.');
  return d.toISOString().slice(0, 10);
}
export function positiveLkr(raw) {
  const amount = Number(raw);
  if (
    !/^\d+(\.\d{1,2})?$/.test(String(raw).trim()) ||
    amount <= 0 ||
    !Number.isSafeInteger(Math.round(amount * 100))
  )
    throw Error('Enter a positive LKR amount with up to two decimal places.');
  return amount;
}
export function activeAccount(data, id) {
  if (!data.accounts.some((a) => a.id === id && !a.archived))
    throw Error('Choose an active account.');
}
export function newPlanId() {
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
}
export function normalizeSchedule(data, draft, previous) {
  activeAccount(data, draft.accountId);
  const name = draft.name.trim();
  if (!name) throw Error('Enter a name.');
  const anchor =
    previous?.next === draft.next && previous.frequency === draft.frequency
      ? previous.anchor
      : Number(draft.next.slice(-2));
  const plan = { ...draft, name, amount: positiveLkr(draft.amount), anchor };
  advanceDay(draft.next, plan);
  return plan;
}
