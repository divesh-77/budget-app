import { Stack } from 'expo-router';
import { Platform, useColorScheme } from 'react-native';
import { useBudgetData } from '../hooks/useBudgetData';
import { resolveTheme } from '../utils/theme';
import { useReduceMotion } from './MotionPreferences';

export function TabStack() {
  const { data } = useBudgetData();
  const systemColorScheme = useColorScheme();
  const preferences = data?.preferences || {};
  const theme = resolveTheme(preferences, systemColorScheme);
  const reduceMotion = useReduceMotion();

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduceMotion ? 'none' : Platform.OS === 'ios' ? 'default' : 'slide_from_right',
        animationMatchesGesture: true,
        gestureEnabled: true,
        gestureDirection: 'horizontal',
        contentStyle: { backgroundColor: theme.bg },
      }}
    />
  );
}
