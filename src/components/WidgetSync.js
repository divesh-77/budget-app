import { useEffect } from 'react';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { widgetSnapshot } from '../utils/widget';

export const widgetsEnabled =
  Platform.OS === 'ios' &&
  Constants.executionEnvironment !== 'storeClient' &&
  Constants.expoConfig?.extra?.budgetWidgets === true;
export function useWidgetSync(data, locked) {
  useEffect(() => {
    if (!widgetsEnabled || !data) return;
    try {
      const summary = require('../widgets/RecordedBudget').default;
      const actions = require('../widgets/BudgetShortcuts').default;
      summary.updateSnapshot(widgetSnapshot(data, locked));
      actions.updateSnapshot({});
    } catch {
      console.warn('Widget update unavailable in this build.');
    }
  }, [data, locked]);
}
