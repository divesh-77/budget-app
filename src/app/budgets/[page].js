import { useLocalSearchParams } from 'expo-router';
import Budget from '../../Budget';

const BUDGET_PAGES = {
  insights: 'Insights',
  forecast: 'Forecast',
  recap: 'Recap',
};

export default function BudgetPageScreen() {
  const { page } = useLocalSearchParams();
  const slug = Array.isArray(page) ? page[0] : page;
  return <Budget tab="Budgets" page={BUDGET_PAGES[slug] || 'Limits'} />;
}
