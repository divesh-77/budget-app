import {fetchRates,stale,withRates} from '../utils/rates';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState, Appearance, Platform } from 'react-native';
import { loadBudgetData, saveBudgetData } from '../storage/budgetStorage';
import { createWriter } from '../utils/writeQueue';

const BudgetDataContext = createContext(null);

export function BudgetDataProvider({ children }) {
  const [loadFailed,setLoadFailed]=useState(false);
  const [data, setData] = useState(null);
  const dataRef = useRef(null);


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
          setLoadFailed(true);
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

  const writer = useRef(null);
  const persist = useCallback(change => {
    writer.current ??= createWriter(
    () => dataRef.current, saveBudgetData, next => {
      dataRef.current = next;
      setData(next);
    }
    );
    return writer.current(change);
  }, []);
  const save = useCallback(change => {
    persist(change).catch(error => {
      Alert.alert('Change not saved', error.message || 'Please try again.');
    });
  }, [persist]);
  const setTheme = useCallback(
    appearance => {
      if (Platform.OS !== 'web') {
        Appearance.setColorScheme(appearance === 'system' ? 'auto' : appearance);
      }
    },
    []
  );

  const [rateStatus,status]=useState('');
  const busy=useRef(false);
  const retry=useRef(0);
  const refresh=useCallback(async (manual=false)=>{
    if(!dataRef.current||busy.current||(!manual&&(!stale(dataRef.current.preferences)||Date.now()<retry.current)))return;
    busy.current=true;
    retry.current=Date.now()+3600000;
    status('Refreshing…');
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const quote=await fetchRates(fetch,controller.signal);
      save(d=>({...d,preferences:withRates(d.preferences,quote)}));
      status('Updated');
    }catch{
      status('Refresh failed. Saved rates are unchanged.');
    }finally{
      clearTimeout(timeout);
      busy.current=false;
    }
  },[save]);
  const ready=!!data;
  useEffect(()=>{
    if(!ready)return;
    const startup=setTimeout(()=>refresh(),0);
    const sub=AppState.addEventListener('change',s=>{if(s==='active')void refresh()});
    return ()=>{clearTimeout(startup);sub.remove()};
  },[ready,refresh]);
  const value = useMemo(() => ({ data, loadFailed, save, persist, setTheme, refresh, rateStatus }), [data, loadFailed, save, persist, setTheme, refresh, rateStatus]);
  return <BudgetDataContext.Provider value={value}>{children}</BudgetDataContext.Provider>;
}

export function useBudgetData() {
  const context = useContext(BudgetDataContext);
  if (!context) throw new Error('useBudgetData must be used inside BudgetDataProvider.');
  return context;
}
