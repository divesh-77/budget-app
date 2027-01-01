import AsyncStorage from '@react-native-async-storage/async-storage';
import { BUDGET_STORAGE_KEY, CATEGORY_PRESETS, STORAGE_VERSION } from '../constants/budget';
import { DEFAULT_PREFERENCES } from '../constants/preferences';
import { migratePreferences } from '../utils/preferences';

export function buildDefaultCategories() {
  return Object.fromEntries(
    Object.entries(CATEGORY_PRESETS).map(([name, preset]) => [
      name,
      {
        name,
        color: preset.color,
        icon: preset.icon,
        subcategories: [...preset.subcategories],
        budget: 0,
      },
    ])
  );
}

export const defaultBudgetData = {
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
  const data = raw ? { ...defaultBudgetData, ...raw } : { ...defaultBudgetData };
  data.preferences = migratePreferences(raw?.preferences, raw?.dark, Boolean(raw));
  if (data.profile) data.profile = { ...data.profile, currency: 'LKR' };
  const defaults = buildDefaultCategories();
  const existing = data.categories || {};
  data.categories = { ...defaults, ...existing };
  data.bnplPlans = Array.isArray(data.bnplPlans) ? data.bnplPlans : [];
  data.subscriptions = Array.isArray(data.subscriptions) ? data.subscriptions : [];
  data.customMerchants = Array.isArray(data.customMerchants) ? data.customMerchants : [];
  data.favoriteMerchants = Array.isArray(data.favoriteMerchants) ? data.favoriteMerchants : [];
  data.recentMerchants = Array.isArray(data.recentMerchants) ? data.recentMerchants : [];
  data.version = STORAGE_VERSION;
  return data;
}

export async function loadBudgetData() {
  const value = await AsyncStorage.getItem(BUDGET_STORAGE_KEY);
  if (!value) return migrateBudgetData(null);
  try {
    return migrateBudgetData(JSON.parse(value));
  } catch {
    return migrateBudgetData(null);
  }
}

export async function saveBudgetData(data) {
  await AsyncStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify({ ...data, version: STORAGE_VERSION }));
}
