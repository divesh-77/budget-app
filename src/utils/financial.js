import { CURRENCY } from '../constants/budget';

export const sumAmounts = items =>
  items.reduce((total, item) => total + Number(item.amount || 0), 0);

export const formatMoney = (amount) => {
  const rounded = Math.round(Number(amount || 0));
  return `${CURRENCY.symbol} ${rounded.toLocaleString('en-LK')}`;
};

export const parseAmount = value =>
  Number(String(value).replace(/,/g, ''));

export const isCurrentMonth = (date, today = new Date()) => {
  const value = new Date(date);
  return value.getMonth() === today.getMonth()
    && value.getFullYear() === today.getFullYear();
};
