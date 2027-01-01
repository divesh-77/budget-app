import { useState } from 'react';
import { ScrollView, Text, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useBudgetData } from '../hooks/useBudgetData';
import { resolveTheme } from '../utils/theme';
import { formatMoney } from '../utils/financial';
import { monthTitle, moveMonth } from '../utils/spendingCalendar';
import { dayKey } from '../utils/planDates';
import { Action, Label, line } from './PlanControls';
import { ValueText } from './AnimatedUI';
export function MonthScreen({ title, content: Content, initialMonth }) {
  const { data } = useBudgetData();
  const c = resolveTheme(data?.preferences, useColorScheme());
  const [month, set] = useState(initialMonth || dayKey().slice(0, 7));
  if (!data) return null;
  const hidden = data.preferences.amountsVisible === false;
  const money = (value) =>
    hidden ? '••••' : formatMoney(value, data.preferences);
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }} edges={['top']}>
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 110 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ ...line, justifyContent: 'space-between' }}>
          <Action c={c} onPress={() => router.back()}>
            ‹ Back
          </Action>
          <Text style={{ color: c.text, fontWeight: '700', fontSize: 22 }}>
            {title}
          </Text>
        </View>
        <View style={{ ...line, justifyContent: 'space-between' }}>
          <Action
            c={c}
            accessibilityLabel="Previous month"
            onPress={() => set(moveMonth(month, -1))}
          >
            ‹
          </Action>
          <Label c={c} strong>
            {monthTitle(month)}
          </Label>
          <Action
            c={c}
            accessibilityLabel="Next month"
            onPress={() => set(moveMonth(month, 1))}
          >
            ›
          </Action>
        </View>
        <Content {...{ month, data, c, hidden, money }} />
      </ScrollView>
    </SafeAreaView>
  );
}
export function AmountPair({ c, totals, money }) {
  return (
    <View style={line}>
      {['income', 'expense'].map((k) => (
        <View key={k} style={{ flex: 1, gap: 4 }}>
          <Label c={c}>{k === 'income' ? 'Income' : 'Expenses'}</Label>
          <ValueText
            style={{
              fontSize: 17,
              fontWeight: '700',
              color: k === 'income' ? c.positive : c.negative,
            }}
          >
            {money(totals[k])}
          </ValueText>
        </View>
      ))}
    </View>
  );
}
