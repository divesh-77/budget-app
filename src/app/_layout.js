import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppLock } from '../components/AppLock';
import '../styles/tabs.css';
import { StatusBar } from 'expo-status-bar';
import { NativeTabs } from 'expo-router/native-tabs';
import { useColorScheme } from 'react-native';
import { BudgetDataProvider, useBudgetData } from '../hooks/useBudgetData';
import { MotionProvider } from '../components/MotionPreferences';
import { resolveTheme } from '../utils/theme';

function AppTabs() {
  const { data } = useBudgetData();
  const systemColorScheme = useColorScheme();
  const preferences = data?.preferences || {};
  const theme = resolveTheme(preferences, systemColorScheme);

  return (
    <MotionProvider
      animationsEnabled={preferences.animationsEnabled !== false}
      hapticsEnabled={preferences.hapticsEnabled === true}
    >
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <NativeTabs
        disableTransparentOnScrollEdge
        indicatorColor={theme.soft}
        labelStyle={{
          default: { color: theme.muted },
          selected: { color: theme.accent },
        }}
        tintColor={theme.accent}
        backgroundColor={theme.card}
      >
        <NativeTabs.Trigger name="(home)">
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
    <GestureHandlerRootView style={{ flex: 1 }}>
      <BudgetDataProvider>
        <AppLock>
          <AppTabs />
        </AppLock>
      </BudgetDataProvider>
    </GestureHandlerRootView>
  );
}
