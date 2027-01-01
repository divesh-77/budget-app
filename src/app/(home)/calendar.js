import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { MonthScreen, AmountPair } from '../../components/MonthScreen';
import { Choices, Label, line, panel } from '../../components/PlanControls';
import { AccountPicker } from '../../components/AccountPicker';
import { PressButton } from '../../components/AnimatedUI';
import { calendarMonth } from '../../utils/spendingCalendar';
import { dayKey, validDay } from '../../utils/planDates';
export default function Calendar() {
  const { date } = useLocalSearchParams();
  return (
    <MonthScreen
      title="Spending calendar"
      initialMonth={validDay(date) ? date.slice(0, 7) : undefined}
      content={CalendarContent}
    />
  );
}
function CalendarContent({ data, c, month, money, hidden }) {
  const { date } = useLocalSearchParams();
  const [account, selectAccount] = useState('all');
  const [type, selectType] = useState('All');
  const [selected, select] = useState(validDay(date) ? date : dayKey());
  const summary = useMemo(
    () => calendarMonth(data.items, month, account, type.toLowerCase()),
    [data.items, month, account, type],
  );
  const active =
    summary.days.find((d) => d.key === selected) || summary.days[0];
  const accounts = useMemo(
    () =>
      data.accounts.map((a) =>
        a.archived
          ? { ...a, archived: false, name: a.name + ' (archived)' }
          : a,
      ),
    [data.accounts],
  );
  return (
    <>
      <View style={panel(c)}>
        <AccountPicker
          c={c}
          accounts={accounts}
          all
          value={account}
          onChange={selectAccount}
        />
        <Choices
          c={c}
          values={['All', 'Income', 'Expense']}
          current={type}
          change={selectType}
        />
        <AmountPair c={c} totals={summary} money={money} />
        <View style={{ ...line, gap: 0 }}>
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((letter, i) => (
            <Text
              key={i}
              style={{
                width: '14.28%',
                textAlign: 'center',
                paddingVertical: 6,
                color: c.muted,
              }}
            >
              {letter}
            </Text>
          ))}
          {Array.from({ length: summary.offset }, (_, i) => (
            <View key={i} style={{ width: '14.28%' }} />
          ))}
          {summary.days.map((day, i) => {
            const chosen = active.key === day.key;
            return (
              <PressButton
                key={day.key}
                accessibilityRole="button"
                accessibilityLabel={
                  day.key + ', ' + day.items.length + ' entries'
                }
                accessibilityState={{ selected: chosen }}
                onPress={() => select(day.key)}
                style={{
                  width: '14.28%',
                  minHeight: 46,
                  borderRadius: 12,
                  backgroundColor: chosen ? c.accent : c.card,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                }}
              >
                <Text
                  style={{
                    color: chosen ? c.accentText : c.text,
                    fontWeight: chosen ? '700' : '500',
                  }}
                >
                  {i + 1}
                </Text>
                <View style={{ ...line, height: 5, gap: 3 }}>
                  {hidden
                    ? day.items.length > 0 && (
                        <View
                          style={{
                            height: 4,
                            width: 4,
                            borderRadius: 2,
                            backgroundColor: chosen ? c.accentText : c.muted,
                          }}
                        />
                      )
                    : ['income', 'expense'].map(
                        (k) =>
                          day[k] > 0 && (
                            <View
                              key={k}
                              style={{
                                height: 5,
                                width: 5,
                                borderRadius: 3,
                                backgroundColor: chosen
                                  ? c.accentText
                                  : k === 'income'
                                    ? c.positive
                                    : c.negative,
                              }}
                            />
                          ),
                      )}
                </View>
              </PressButton>
            );
          })}
        </View>
      </View>
      <View style={panel(c)}>
        <Label c={c} strong>
          {active.key} · {active.items.length} entries
        </Label>
        <AmountPair c={c} totals={active} money={money} />
        {!active.items.length && (
          <Label c={c}>No matching entries on this day.</Label>
        )}
        {active.items.map((item) => (
          <PressButton
            accessibilityRole="button"
            key={item.id}
            onPress={() =>
              router.push({
                pathname: '/history',
                params: { transactionId: String(item.id) },
              })
            }
            style={{
              ...line,
              paddingVertical: 12,
              borderTopWidth: 1,
              borderTopColor: c.border,
            }}
          >
            <View style={{ flex: 1, gap: 3 }}>
              <Label c={c} strong>
                {item.merchant || item.category}
              </Label>
              <Label c={c}>
                {data.accounts.find((a) => a.id === item.accountId)?.name}
              </Label>
            </View>
            <Text
              style={{
                color: item.type === 'income' ? c.positive : c.negative,
                fontWeight: '600',
                maxWidth: '50%',
              }}
            >
              {money(item.amount)} ›
            </Text>
          </PressButton>
        ))}
      </View>
    </>
  );
}
