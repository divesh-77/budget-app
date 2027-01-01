import { useMemo } from 'react';
import { View } from 'react-native';
import { router } from 'expo-router';
import { dayKey } from '../utils/planDates';
import { calendarMonth } from '../utils/spendingCalendar';
import { AmountPair } from './MonthScreen';
import { Action, Label, panel } from './PlanControls';
export function CalendarOverview({ data, c, money }) {
  const today = dayKey();
  const totals = useMemo(
    () =>
      calendarMonth(data.items, today.slice(0, 7)).days[
        Number(today.slice(-2)) - 1
      ],
    [data.items, today],
  );
  return (
    <View style={panel(c)}>
      <Label c={c} strong>
        Today · {totals.items.length} entries
      </Label>
      <AmountPair c={c} totals={totals} money={money} />
      <Action c={c} onPress={() => router.push('/calendar')}>
        Spending calendar ›
      </Action>
    </View>
  );
}
