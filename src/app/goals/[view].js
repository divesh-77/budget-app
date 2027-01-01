import { useLocalSearchParams } from 'expo-router';
import Budget from '../../Budget';

const PLAN_PAGES = {
  recurring: 'Recurring',
  lending: 'Money owed',
  allowance: 'Allowance',
  goals: 'Goals',
  bills: 'Bills',
  debts: 'Debts',
  subscriptions: 'Subscriptions',
  bnpl: 'BNPL',
};

export default function GoalsPageScreen() {
  const { view } = useLocalSearchParams();
  const slug = Array.isArray(view) ? view[0] : view;
  return <Budget tab="Plan" view={PLAN_PAGES[slug] || 'Overview'} />;
}
