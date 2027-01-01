import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { colomboClock } from '../utils/quotes';

export function useColomboClock(enabled) {
  const [clock, setClock] = useState(() => colomboClock(Date.now()));
  useEffect(() => {
    if (!enabled) return;
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      const value = colomboClock(Date.now());
      setClock(value);
      timer = setTimeout(refresh, value.next);
    };
    timer = setTimeout(refresh, colomboClock(Date.now()).next);
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      clearTimeout(timer);
      listener.remove();
    };
  }, [enabled]);
  return clock;
}
