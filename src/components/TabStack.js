import { Stack } from 'expo-router';
import { Platform, useColorScheme } from 'react-native';
import { useBudgetData } from '../hooks/useBudgetData';
import { THEMES } from '../theme/theme';
import { useReduceMotion } from './MotionPreferences';

export function TabStack() {
  const { data } = useBudgetData();
  const systemColorScheme = useColorScheme();
  const preferences = data?.preferences || {};
  const appearance = preferences.appearance || 'system';
  const dark = appearance === 'dark' || (appearance === 'system' && systemColorScheme === 'dark');
  const reduceMotion = useReduceMotion();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : Platform.OS === 'ios' ? 'default' : 'slide_from_right',
        animationMatchesGesture: true,
        gestureEnabled: true,
        gestureDirection: 'horizontal',
        contentStyle: { backgroundColor: dark ? THEMES.dark.bg : THEMES.light.bg },
      }}
    />
  );
}
