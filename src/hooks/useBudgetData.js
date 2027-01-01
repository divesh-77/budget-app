import { useCallback, useRef, useState } from 'react';
import { Alert, Appearance } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { loadBudgetData, saveBudgetData } from '../storage/budgetStorage';

export function useBudgetData() {
  const [data, setData] = useState(null);
  const dataRef = useRef(null);
  const writeQueueRef = useRef(Promise.resolve());

  useFocusEffect(
    useCallback(() => {
      loadBudgetData()
        .then(next => {
          dataRef.current = next;
          setData(next);
        })
        .catch(() => Alert.alert('Could not load your data', 'Close the app and open it again.'));
    }, [])
  );

  const enqueueWrite = useCallback(next => {
    writeQueueRef.current = writeQueueRef.current
      .catch(() => {})
      .then(() => saveBudgetData(next));
    return writeQueueRef.current;
  }, []);

  const save = useCallback(change => {
    setData(prev => {
      const base = prev ?? dataRef.current ?? {};
      const next = typeof change === 'function' ? change(base) : { ...base, ...change };
      dataRef.current = next;
      enqueueWrite(next).catch(() => Alert.alert('Could not save'));
      return next;
    });
  }, [enqueueWrite]);

  const persist = useCallback(async change => {
    const base = dataRef.current ?? {};
    const next = typeof change === 'function' ? change(base) : { ...base, ...change };
    dataRef.current = next;
    setData(next);
    await enqueueWrite(next);
  }, [enqueueWrite]);

  const setTheme = useCallback(
    appearance => Appearance.setColorScheme(appearance === 'system' ? 'auto' : appearance),
    []
  );

  return { data, setData, save, persist, setTheme };
}
