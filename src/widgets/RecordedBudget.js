import { Text, VStack } from '@expo/ui/swift-ui';
import {
  containerBackground,
  font,
  widgetURL,
} from '@expo/ui/swift-ui/modifiers';
import { PlatformColor } from 'react-native';
import { createWidget } from 'expo-widgets';

function RecordedBudget(props, environment) {
  'widget';
  return (
    <VStack
      alignment="leading"
      spacing={6}
      modifiers={[
        containerBackground(PlatformColor('systemBackground'), 'widget'),
        widgetURL('budgetapp:///accounts'),
      ]}
    >
      <Text modifiers={[font({ size: 12, weight: 'semibold' })]}>
        Recorded · LKR
      </Text>
      <Text modifiers={[font({ size: 21, weight: 'bold' })]}>
        {props.balance || '••••'}
      </Text>
      {props.day ? (
        <Text>
          {props.day} · {props.spent} spent
        </Text>
      ) : (
        <Text>Open Budget</Text>
      )}
      {props.remaining ? <Text>{props.remaining} left</Text> : null}
      {environment.widgetFamily === 'systemMedium' && props.month ? (
        <Text>{props.month}</Text>
      ) : null}
    </VStack>
  );
}
export default createWidget('RecordedBudget', RecordedBudget, {
  balance: '••••',
});
