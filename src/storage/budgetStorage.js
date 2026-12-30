import AsyncStorage from '@react-native-async-storage/async-storage';
import { BUDGET_STORAGE_KEY, CATEGORIES } from '../constants/budget';

export const defaultBudgetData = {
  budget: 0,
  items: [],
  goals: [],
  dark: false,
  profile: null,
  categories: Object.fromEntries(Object.entries(CATEGORIES).map(([name, color]) => [
    name,
    { name, color, icon: { Food: '🍲', Transport: '🛺', Bills: '🧾', Shopping: '🛒', Fun: '🎲', Other: '🗂️' }[name] || '🏷️', subcategories: [], budget: 0 },
  ])),
};

export async function loadBudgetData() {
  const value = await AsyncStorage.getItem(BUDGET_STORAGE_KEY);
  const data = value
    ? { ...defaultBudgetData, ...JSON.parse(value) }
    : { ...defaultBudgetData };
  if (data.profile) data.profile = { ...data.profile, currency: 'LKR' };
  if (!data.categories) {
    data.categories = Object.fromEntries(Object.entries(CATEGORIES).map(([name, color]) => [
      name,
      { name, color, icon: { Food: '🍲', Transport: '🛺', Bills: '🧾', Shopping: '🛒', Fun: '🎲', Other: '🗂️' }[name] || '🏷️', subcategories: [], budget: 0 },
    ]));
  }
  return data;
}

export async function saveBudgetData(data) {
  await AsyncStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(data));
}
