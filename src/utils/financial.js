import { COLOMBO_TIMEZONE, CURRENCY } from '../constants/budget.js';
import { CURRENCIES } from '../constants/preferences.js';

export const sumAmounts = items =>
  items.reduce((total, item) => total + Math.round(Number(item.amount || 0) * 100), 0) / 100;

export const toBaseCurrency = (amount, preferences = {}) => {
  const currency = preferences.defaultCurrency || CURRENCY.code;
  if (currency === CURRENCY.code) return Number(amount);
  const rate = Number(preferences.exchangeRates?.[currency]);
  if (!Number.isFinite(rate) || rate <= 0) {
    throw new RangeError(`Set a valid LKR exchange rate for ${currency} first.`);
  }
  return Math.round(Number(amount) * rate * 100) / 100;
};

export const fromBaseCurrency = (amount, currency, exchangeRates = {}) => {
  if (!currency || currency === CURRENCY.code) return Number(amount);
  const rate = Number(exchangeRates[currency]);
  if (!Number.isFinite(rate) || rate <= 0) throw RangeError('Missing rate for '+currency);
  return Number(amount) / rate;
};

function formatCurrencyAmount(amount, currency, format, exchangeRates) {
  const details = CURRENCIES.find(item => item.code === currency) || CURRENCIES[0];
  const value = fromBaseCurrency(amount, details.code, exchangeRates);
  const formatted = details.code === CURRENCY.code
    ? value.toLocaleString(CURRENCY.locale,{maximumFractionDigits:2})
    : (Math.round(value * 100) / 100).toLocaleString(CURRENCY.locale, {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    });
  if (format === 'code') return `${details.code} ${formatted}`;
  if (format === 'suffix') return `${formatted} ${details.code}`;
  return `${details.symbol} ${formatted}`;
}

export const formatMoney = (amount, preferences) => {
  const rounded = Math.round(Number(amount || 0));
  if (preferences) {
    const exchangeRates = preferences.exchangeRates || {};
    const requestedCurrency = preferences.defaultCurrency || CURRENCY.code;
    const currency = exchangeRates[requestedCurrency] ? requestedCurrency : CURRENCY.code;
    const primary = formatCurrencyAmount(
      amount,
      currency,
      preferences.currencyFormat || 'symbol',
      exchangeRates
    );
    const secondary = (preferences.secondaryCurrencies || [])
      .filter(code => code !== currency && exchangeRates[code])
      .slice(0, 2)
      .map(code => formatCurrencyAmount(amount, code, 'symbol', exchangeRates));
    return [primary, ...secondary].join(' · ');
  }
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
