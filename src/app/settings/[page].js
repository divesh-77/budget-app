import { useLocalSearchParams } from 'expo-router';
import Budget from '../../Budget';

export default function SettingsPageScreen() {
  const { page } = useLocalSearchParams();
  return <Budget tab="Settings" page={Array.isArray(page) ? page[0] : page} />;
}
