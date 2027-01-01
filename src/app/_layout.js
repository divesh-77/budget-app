import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';
import { BudgetDataProvider, useBudgetData } from '../hooks/useBudgetData';
import { MotionProvider } from '../components/MotionPreferences';
import { COLORS } from '../theme/theme';

function AppTabs() {
  const { data } = useBudgetData();
  const systemColorScheme = useColorScheme();
  const preferences = data?.preferences || {};
  const appearance = preferences.appearance || 'system';
  const dark = appearance === 'dark' || (appearance === 'system' && systemColorScheme === 'dark');

  return (
    <MotionProvider
      animationsEnabled={preferences.animationsEnabled !== false}
      hapticsEnabled={preferences.hapticsEnabled === true}>
      <NativeTabs
        disableTransparentOnScrollEdge
        tintColor={preferences.accentColor || COLORS.blue}
        backgroundColor={dark ? '#111318' : '#FFFFFF'}>
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Icon sf="house.fill" />
          <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="history">
          <NativeTabs.Trigger.Icon sf="clock.fill" />
          <NativeTabs.Trigger.Label>History</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="budgets">
          <NativeTabs.Trigger.Icon sf="chart.pie.fill" />
          <NativeTabs.Trigger.Label>Budgets</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="goals">
          <NativeTabs.Trigger.Icon sf="square.grid.2x2.fill" />
          <NativeTabs.Trigger.Label>Plan</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="settings">
          <NativeTabs.Trigger.Icon sf="gearshape.fill" />
          <NativeTabs.Trigger.Label>Settings</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      </NativeTabs>
    </MotionProvider>
  );
}

export default function Layout() {
  return (
    <BudgetDataProvider>
      <AppTabs />
    </BudgetDataProvider>
  );
}
