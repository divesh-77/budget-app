import {
  CURRENCIES,
  DEFAULT_PREFERENCES,
  LANDING_PAGES,
} from '../constants/preferences.js';
import { CURRENCY } from '../constants/budget.js';
import { THEME_PRESETS } from '../theme/theme.js';
import { isHexColor, normalizeCustomTheme } from './theme.js';

export function migratePreferences(stored, legacyDark, hasStoredData) {
  const preferences = stored && typeof stored === 'object' ? stored : {};
  const rawRates = preferences.exchangeRates && typeof preferences.exchangeRates === 'object'
    ? preferences.exchangeRates
    : {};
  const exchangeRates = Object.fromEntries(
    Object.entries(rawRates).filter(
      ([code, rate]) =>
        CURRENCIES.some(currency => currency.code === code)
        && Number.isFinite(Number(rate))
        && Number(rate) > 0
    )
  );
  exchangeRates[CURRENCY.code] = 1;
  const requestedCurrency = preferences.defaultCurrency;
  const defaultCurrency = exchangeRates[requestedCurrency] ? requestedCurrency : CURRENCY.code;
  const legacyAppearance = hasStoredData ? (legacyDark ? 'dark' : 'light') : 'system';
  const requestedLandingPage = preferences.landingPage === 'Goals' ? 'Plan' : preferences.landingPage;
  const customTheme = normalizeCustomTheme(preferences.customTheme);
  const requestedTheme = preferences.themeId ?? DEFAULT_PREFERENCES.themeId;

  return {
    ...DEFAULT_PREFERENCES,
    ...preferences,
    appearance: ['system', 'light', 'dark'].includes(preferences.appearance)
      ? preferences.appearance
      : legacyAppearance,
    accentColor: preferences.accentColor == null
      ? DEFAULT_PREFERENCES.accentColor
      : isHexColor(preferences.accentColor)
      ? preferences.accentColor.toUpperCase()
      : DEFAULT_PREFERENCES.accentColor,
    themeId: requestedTheme === 'custom' && customTheme
      ? 'custom'
      : THEME_PRESETS.some(theme => theme.id === requestedTheme)
        ? requestedTheme
        : 'ocean',
    customTheme,
    landingPage: LANDING_PAGES.includes(requestedLandingPage)
      ? requestedLandingPage
      : DEFAULT_PREFERENCES.landingPage,
    transactionLayout: ['comfortable', 'compact'].includes(preferences.transactionLayout)
      ? preferences.transactionLayout
      : DEFAULT_PREFERENCES.transactionLayout,
    currencyFormat: ['symbol', 'code', 'suffix'].includes(preferences.currencyFormat)
      ? preferences.currencyFormat
      : DEFAULT_PREFERENCES.currencyFormat,
    amountsVisible: preferences.amountsVisible !== false,
    animationsEnabled: preferences.animationsEnabled !== false,
    hapticsEnabled: preferences.hapticsEnabled === true,
    defaultCurrency,
    secondaryCurrencies: Array.isArray(preferences.secondaryCurrencies)
      ? preferences.secondaryCurrencies
        .filter(code => code !== defaultCurrency && exchangeRates[code])
        .slice(0, 2)
      : [],
    exchangeRates,
  };
}
