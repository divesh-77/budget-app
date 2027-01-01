import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { MotionPressable } from './AnimatedUI';
import { buildMonthlyRecap, getPreviousMonthKey } from '../utils/monthlyRecap';
import { getColomboDateKey } from '../utils/planDates';

function formatMonthLabel(monthKey) {
  const [y, m] = String(monthKey).split('-').map(Number);
  if (!y || !m) return monthKey;
  const date = new Date(Date.UTC(y, m - 1, 15));
  return date.toLocaleDateString('en-LK', { month: 'long', year: 'numeric', timeZone: 'Asia/Colombo' });
}

function getNextMonthKey(monthKey) {
  const [y, m] = String(monthKey).split('-').map(Number);
  if (!y || !m) return monthKey;
  const nextYear = m === 12 ? y + 1 : y;
  const nextMonth = m === 12 ? 1 : m + 1;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
}

export function MonthlyRecap({ data, c, s, text, money, hidden }) {
  const currentMonth = getColomboDateKey(new Date()).slice(0, 7);
  const [monthKey, setMonthKey] = useState(currentMonth);

  const recap = useMemo(() => buildMonthlyRecap(data, monthKey), [data, monthKey]);
  const canGoNext = monthKey < currentMonth;

  return (
    <View style={{ gap: 12 }}>
      <View style={[s.card, { backgroundColor: c.card }, s.between]}>
        <MotionPressable accessibilityRole="button" onPress={() => setMonthKey(getPreviousMonthKey(monthKey))}>
          <Text style={{ color: c.accent, fontSize: 15, fontWeight: '700' }}>‹ Prev</Text>
        </MotionPressable>
        <Text style={[text, { fontSize: 17, fontWeight: '800' }]}>{formatMonthLabel(monthKey)}</Text>
        <MotionPressable
          accessibilityRole="button"
          disabled={!canGoNext}
          onPress={() => canGoNext && setMonthKey(getNextMonthKey(monthKey))}
        >
          <Text style={{ color: canGoNext ? c.accent : c.muted, fontSize: 15, fontWeight: '700' }}>Next ›</Text>
        </MotionPressable>
      </View>

      <View style={[s.card, { backgroundColor: c.card, gap: 10 }]}>
        <Text style={{ color: c.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>Cash flow</Text>
        <Text style={{ color: recap.netCashFlow >= 0 ? c.positive : c.negative, fontSize: 28, fontWeight: '800' }}>
          {recap.netCashFlow >= 0 ? '+' : '-'} {money(Math.abs(recap.netCashFlow))}
        </Text>
        <View style={[s.between, { paddingTop: 4 }]}>
          <View>
            <Text style={{ color: c.muted, fontSize: 12 }}>Income</Text>
            <Text style={{ color: c.positive, fontSize: 16, fontWeight: '700' }}>{money(recap.totalIncome)}</Text>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={{ color: c.muted, fontSize: 12 }}>Expenses</Text>
            <Text style={{ color: c.negative, fontSize: 16, fontWeight: '700' }}>{money(recap.totalExpenses)}</Text>
          </View>
        </View>
        {recap.previousMonth.totalExpenses > 0 && (
          <Text style={{ color: c.muted, fontSize: 13 }}>
            Expenses {recap.previousMonth.expenseDelta >= 0 ? 'up' : 'down'} {money(Math.abs(recap.previousMonth.expenseDelta))} vs {formatMonthLabel(recap.previousMonth.monthKey)}
          </Text>
        )}
      </View>

      <View style={[s.card, { backgroundColor: c.card, gap: 10 }]}>
        <Text style={{ color: c.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>Highlights</Text>
        <RecapRow
          label="Top category"
          value={recap.biggestCategory ? `${recap.biggestCategory.name} (${money(recap.biggestCategory.amount)})` : 'No expenses'}
          c={c}
        />
        <RecapRow
          label="Most-used merchant"
          value={recap.mostUsedMerchant ? `${recap.mostUsedMerchant.name} (${recap.mostUsedMerchant.count}×)` : 'None'}
          c={c}
        />
        <RecapRow
          label="Largest expense"
          value={recap.largestExpense ? `${recap.largestExpense.name} (${money(recap.largestExpense.amount)})` : 'None'}
          c={c}
        />
      </View>

      <View style={[s.card, { backgroundColor: c.card, gap: 10 }]}>
        <Text style={{ color: c.muted, fontSize: 12, fontWeight: '700', textTransform: 'uppercase' }}>Commitments & travel</Text>
        <RecapRow label="Subscriptions" value={money(recap.subscriptionSpending)} c={c} />
        <RecapRow label="BNPL payments" value={money(recap.bnplPayments)} c={c} />
        <RecapRow label="Transport" value={money(recap.transportSpending)} c={c} />
      </View>

      {recap.budgetUtilization.totalLimit > 0 && (
        <View style={[s.card, { backgroundColor: c.card, gap: 8 }]}>
          <View style={s.between}>
            <Text style={[text, { fontWeight: '700' }]}>Budget utilization</Text>
            <Text style={{ color: recap.budgetUtilization.percentage > 100 ? c.negative : c.accent, fontWeight: '700' }}>
              {hidden ? '••%' : `${recap.budgetUtilization.percentage}%`}
            </Text>
          </View>
          <Text style={{ color: c.muted, fontSize: 13 }}>
            {money(recap.budgetUtilization.totalSpent)} of {money(recap.budgetUtilization.totalLimit)}
          </Text>
        </View>
      )}

      {recap.savingsGoalProgress.count > 0 && (
        <View style={[s.card, { backgroundColor: c.card, gap: 8 }]}>
          <View style={s.between}>
            <Text style={[text, { fontWeight: '700' }]}>Savings goals ({recap.savingsGoalProgress.count})</Text>
            <Text style={{ color: c.positive, fontWeight: '700' }}>
              {hidden ? '••%' : `${recap.savingsGoalProgress.percentage}%`}
            </Text>
          </View>
          <Text style={{ color: c.muted, fontSize: 13 }}>
            {money(recap.savingsGoalProgress.totalSaved)} saved of {money(recap.savingsGoalProgress.totalTarget)}
          </Text>
        </View>
      )}
    </View>
  );
}

function RecapRow({ label, value, c }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
      <Text style={{ color: c.muted, fontSize: 14 }}>{label}</Text>
      <Text style={{ color: c.text, fontSize: 14, fontWeight: '700', flex: 1, textAlign: 'right' }}>{value}</Text>
    </View>
  );
}
