import { useReducedMotion } from 'react-native-reanimated';
import { createContext, useContext, useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

const MotionContext = createContext({ reduceMotion: false, hapticsEnabled: false });

export function MotionProvider({ children, animationsEnabled = true, hapticsEnabled = false }) {
  const initial = useReducedMotion();
  const [systemReduceMotion, setSystemReduceMotion] = useState(initial);

  useEffect(() => {
    let active = true;
    AccessibilityInfo.isReduceMotionEnabled().then(enabled => {
      if (active) setSystemReduceMotion(enabled);
    });
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystemReduceMotion);
    return () => {
      active = false;
      subscription.remove();
    };
  }, []);

  const preferences = {
    reduceMotion: systemReduceMotion || !animationsEnabled,
    hapticsEnabled,
  };

  return (
    <MotionContext.Provider value={preferences}>
      {children}
    </MotionContext.Provider>
  );
}

export function useReduceMotion() {
  return useContext(MotionContext).reduceMotion;
}

export function useHapticsEnabled() {
  return useContext(MotionContext).hapticsEnabled;
}
