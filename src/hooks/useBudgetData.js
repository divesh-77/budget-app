import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Appearance, Platform } from 'react-native';
import { loadBudgetData, saveBudgetData } from '../storage/budgetStorage';
import { applyBudgetChange } from '../utils/budgetData';

const BudgetDataContext = createContext(null);

export function BudgetDataProvider({ children }) {
  const [data, setData] = useState(null);
  const dataRef = useRef(null);
  const writeQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    let active = true;
    loadBudgetData()
      .then(next => {
        if (!active) return;
        dataRef.current = next;
        setData(next);
      })
      .catch(error => {
        console.error('Could not load saved budget data', error);
        if (active) {
          Alert.alert(
            'Could not load your data',
            'Your saved data was not replaced. Try closing and reopening the app.'
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const enqueueWrite = useCallback(next => {
    const write = writeQueueRef.current
      .catch(() => undefined)
      .then(() => saveBudgetData(next));
    writeQueueRef.current = write;
    return write;
  }, []);

  const update = useCallback((change, shouldReportFailure) => {
    const next = applyBudgetChange(dataRef.current, change);
    dataRef.current = next;
    setData(next);
    const write = enqueueWrite(next);
    if (shouldReportFailure) {
      write.catch(error => {
        console.error('Could not save budget data', error);
        Alert.alert(
          'Could not save your data',
          'Your latest changes may not be stored on this device. Please try again before closing the app.'
        );
      });
    }
    return write;
  }, [enqueueWrite]);

  const save = useCallback(change => {
    update(change, true);
  }, [update]);

  const persist = useCallback(change => update(change, false), [update]);
  const setTheme = useCallback(
    appearance => {
      if (Platform.OS !== 'web') {
        Appearance.setColorScheme(appearance === 'system' ? 'auto' : appearance);
      }
    },
    []
  );

  const value = useMemo(() => ({ data, save, persist, setTheme }), [data, save, persist, setTheme]);
  return <BudgetDataContext.Provider value={value}>{children}</BudgetDataContext.Provider>;
}

export function useBudgetData() {
  const context = useContext(BudgetDataContext);
  if (!context) throw new Error('useBudgetData must be used inside BudgetDataProvider.');
  return context;
}
