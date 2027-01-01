import {migrateCategoryLimits} from './categories.js';
import {linkLegacyPayments} from './payments.js';
import { initialAccounts } from './accounts.js';
import { BUDGET_STORAGE_KEY, CATEGORY_PRESETS, STORAGE_VERSION } from '../constants/budget.js';
import { DEFAULT_PREFERENCES } from '../constants/preferences.js';
import { migratePreferences } from './preferences.js';

export function buildDefaultCategories() {
  return Object.fromEntries(
    Object.entries(CATEGORY_PRESETS).map(([name, preset]) => [
      name,
      {
        name,
        color: preset.color,
        icon: preset.icon,
        subcategories: [...preset.subcategories],
      },
    ])
  );
}

export const defaultBudgetData = {
  ...initialAccounts(),
  version: STORAGE_VERSION,
  budget: 0,
  items: [],
  goals: [],
  dark: false,
  preferences: DEFAULT_PREFERENCES,
  profile: null,
  categories: buildDefaultCategories(),
  bnplPlans: [],
  subscriptions: [],
  customMerchants: [],
  favoriteMerchants: [],
  recentMerchants: [],
};

export function migrateBudgetData(raw) {
  if (raw !== null && raw !== undefined && (typeof raw !== 'object' || Array.isArray(raw))) {
    throw new TypeError('Saved budget data must be an object.');
  }

  const data = raw ? { ...defaultBudgetData, ...raw } : { ...defaultBudgetData };
  data.preferences = migratePreferences(raw?.preferences, raw?.dark, Boolean(raw));
  if (data.profile) data.profile = { ...data.profile, currency: 'LKR' };

  const hasSavedCategories = raw?.categories
    && typeof raw.categories === 'object'
    && !Array.isArray(raw.categories);
  data.categories = hasSavedCategories ? raw.categories : buildDefaultCategories();

  for (const key of [
    'accounts','adjustments','transfers',
    'items',
    'goals',
    'bnplPlans',
    'subscriptions',
    'customMerchants',
    'favoriteMerchants',
    'recentMerchants',
  ]) {
    if (!Array.isArray(data[key])) {
      throw new TypeError(`Saved budget data contains an invalid ${key} list.`);
    }
  }

  data.items = data.items.map(item => item.accountId ? item : {...item,accountId:'legacy'});
  data.version = STORAGE_VERSION;
  return linkLegacyPayments(migrateCategoryLimits(data));
}

export function parseBudgetData(value) {
  if (value === null) return migrateBudgetData(null);
  const raw = JSON.parse(value);
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new TypeError('Saved budget data must be a JSON object.');
  }
  return migrateBudgetData(raw);
}

export function applyBudgetChange(current, change) {
  if (!current) throw new Error('Budget data has not finished loading.');
  return typeof change === 'function' ? change(current) : { ...current, ...change };
}

export { BUDGET_STORAGE_KEY };
