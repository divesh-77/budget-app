import { NativeTabs } from 'expo-router/native-tabs';

export default function Layout() {
  const tabs = [
    ['index', 'Home', 'house.fill'],
    ['stats', 'Stats', 'chart.bar.fill'],
    ['goals', 'Goals', 'target'],
  ];
  return (
    <NativeTabs>
      {tabs.map(([name, label, icon]) => (
        <NativeTabs.Trigger key={name} name={name}>
          <NativeTabs.Trigger.Icon sf={icon} />
          <NativeTabs.Trigger.Label>{label}</NativeTabs.Trigger.Label>
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}