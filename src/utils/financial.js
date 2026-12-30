import { CURRENCIES } from '../constants/budget';

export const sumAmounts = items =>
  items.reduce((total, item) => total + Number(item.amount || 0), 0);

export const formatMoney = (amount, currency = 'INR') => {
  const code = CURRENCIES[currency] ? currency : 'INR';
  const rounded = Math.round(Number(amount || 0));
  const locale = code === 'INR' ? 'en-IN' : 'en-US';
  return `${CURRENCIES[code].symbol} ${rounded.toLocaleString(locale)}`;
};

export const parseAmount = value =>
  Number(String(value).replace(/,/g, ''));

export const isCurrentMonth = (date, today = new Date()) => {
  const value = new Date(date);
  return value.getMonth() === today.getMonth()
    && value.getFullYear() === today.getFullYear();
};
