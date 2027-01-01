import { Link, VStack } from '@expo/ui/swift-ui';
import { containerBackground } from '@expo/ui/swift-ui/modifiers';
import { PlatformColor } from 'react-native';
import { createWidget } from 'expo-widgets';

function BudgetShortcuts() {
  'widget';
  return (
    <VStack
      alignment="leading"
      spacing={12}
      modifiers={[
        containerBackground(PlatformColor('systemBackground'), 'widget'),
      ]}
    >
      <Link destination="budgetapp:///?entry=expense" label="−   Add expense" />
      <Link destination="budgetapp:///?entry=income" label="+   Add income" />
      <Link destination="budgetapp:///accounts" label="View accounts" />
    </VStack>
  );
}
export default createWidget('BudgetShortcuts', BudgetShortcuts, {});
