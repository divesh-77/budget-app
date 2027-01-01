import assert from 'node:assert/strict';
import test from 'node:test';
import { formatMoney, fromBaseCurrency, toBaseCurrency } from '../src/utils/financial.js';
import { migratePreferences } from '../src/utils/preferences.js';

test('preference migration preserves a legacy theme and defaults new installs to system appearance', () => {
  const migrated = migratePreferences(undefined, true, true);
  const fresh = migratePreferences(undefined, false, false);
  const oldLandingPage = migratePreferences({ landingPage: 'Goals' }, false, true);

  assert.equal(migrated.appearance, 'dark');
  assert.equal(migrated.defaultCurrency, 'LKR');
  assert.equal(fresh.appearance, 'system');
  assert.equal(oldLandingPage.landingPage, 'Plan');
});

test('manual currency rates convert new entries and format saved LKR amounts', () => {
  const preferences = {
    defaultCurrency: 'USD',
    currencyFormat: 'code',
    exchangeRates: { LKR: 1, USD: 300 },
    secondaryCurrencies: ['LKR'],
  };

  assert.equal(toBaseCurrency(2, preferences), 600);
  assert.equal(fromBaseCurrency(600, 'USD', preferences.exchangeRates), 2);
  assert.equal(formatMoney(600, preferences), 'USD 2 · Rs. 600');
});

test('non-LKR currency entry requires a configured rate', () => {
  assert.throws(
    () => toBaseCurrency(10, { defaultCurrency: 'USD', exchangeRates: { LKR: 1 } }),
    /Set a valid LKR exchange rate for USD first/
  );
});
