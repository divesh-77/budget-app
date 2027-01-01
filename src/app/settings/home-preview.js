import { useLocalSearchParams } from 'expo-router';
import Budget from '../../Budget';
export default function HomePreview() {
  const { order, hidden } = useLocalSearchParams();
  return (
    <Budget
      tab="Home"
      preview={{
        order: String(order || '').split(','),
        hidden: String(hidden || '').split(','),
      }}
    />
  );
}
