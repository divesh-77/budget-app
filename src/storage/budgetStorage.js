import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  BUDGET_STORAGE_KEY,
  defaultBudgetData,
  parseBudgetData,
} from '../utils/budgetData';

export {
  buildDefaultCategories,
  defaultBudgetData,
  migrateBudgetData,
  parseBudgetData,
} from '../utils/budgetData';

export async function loadBudgetData() {
  const value = await AsyncStorage.getItem(BUDGET_STORAGE_KEY);
  return parseBudgetData(value);
}

export async function saveBudgetData(data) {
  await AsyncStorage.setItem(
    BUDGET_STORAGE_KEY,
    JSON.stringify({ ...data, version: defaultBudgetData.version })
  );
}
