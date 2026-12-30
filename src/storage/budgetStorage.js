import AsyncStorage from '@react-native-async-storage/async-storage';
import { BUDGET_STORAGE_KEY } from '../constants/budget';

export const defaultBudgetData = {
  budget: 0,
  items: [],
  goals: [],
  dark: false,
  profile: null,
};

export async function loadBudgetData() {
  const value = await AsyncStorage.getItem(BUDGET_STORAGE_KEY);
  const data = value
    ? { ...defaultBudgetData, ...JSON.parse(value) }
    : { ...defaultBudgetData };
  if (data.profile) data.profile = { ...data.profile, currency: 'LKR' };
  return data;
}

export async function saveBudgetData(data) {
  await AsyncStorage.setItem(BUDGET_STORAGE_KEY, JSON.stringify(data));
}
