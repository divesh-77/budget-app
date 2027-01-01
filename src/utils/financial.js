import { COLOMBO_TIMEZONE, CURRENCY } from '../constants/budget';

export const sumAmounts = items =>
  items.reduce((total, item) => total + Math.round(Number(item.amount || 0) * 100), 0) / 100;

export const formatMoney = (amount) => {
  const rounded = Math.round(Number(amount || 0));
  return `${CURRENCY.symbol} ${rounded.toLocaleString(CURRENCY.locale)}`;
};

export const parseAmount = value =>
  Number(String(value).replace(/,/g, ''));

export const isCurrentMonth = (date, today = new Date()) => {
  const value = new Date(date);
  return value.getMonth() === today.getMonth()
    && value.getFullYear() === today.getFullYear();
};

export const formatColomboDate = (date) => {
  try {
    return new Date(date).toLocaleDateString(CURRENCY.locale, { timeZone: COLOMBO_TIMEZONE });
  } catch {
    return new Date(date).toLocaleDateString();
  }
};

export const formatColomboTime = (date) => {
  try {
    return new Date(date).toLocaleTimeString(CURRENCY.locale, {
      timeZone: COLOMBO_TIMEZONE,
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
};
