import { useCallback, useState } from 'react';
import { Alert, Appearance } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { loadBudgetData, saveBudgetData } from '../storage/budgetStorage';

export function useBudgetData() {
  const [data, setData] = useState(null);

  useFocusEffect(
    useCallback(() => {
      loadBudgetData()
        .then(next => setData(next))
        .catch(() => Alert.alert('Could not load your data', 'Close the app and open it again.'));
    }, [])
  );

  const save = change => {
    const next = { ...data, ...change };
    setData(next);
    saveBudgetData(next).catch(() => Alert.alert('Could not save'));
  };

  const persist = async change => {
    const next = { ...data, ...change };
    await saveBudgetData(next);
    setData(next);
  };

  const setTheme = useCallback(
    dark => Appearance.setColorScheme(dark ? 'dark' : 'light'),
    []
  );

  return { data, setData, save, persist, setTheme };
}
