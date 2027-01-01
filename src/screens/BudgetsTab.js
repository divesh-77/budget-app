import { useState } from 'react';
import { useRouter } from 'expo-router';
import { Pressable, Text, TextInput, View } from 'react-native';
import { Tap } from '../components/AnimatedUI';
import { sumAmounts as sum } from '../utils/financial';
import { budgetStyles as s } from '../styles/budgetStyles';
import { getMerchantSpending } from '../data/merchants';
import { getTransportAnalytics } from '../utils/transport';
import { getBnplSummary } from '../utils/bnpl';
import { getSubscriptionProjections } from '../utils/subscriptions';
import { groupCategories } from '../utils/categories';

export function BudgetsTab({
  data,
  c,
  text,
  card,
  cats,
  icons,
  page,
  setCategoryManagerVisible,
  income,
  spent,
  lastSpent,
  score,
  tips,
  balance,
  net,
  cut,
  setCut,
  extra,
  setExtra,
  whatIf,
  expenses,
  rule,
  today,
  money,
  green,
  red,
  blue,
  chip,
  row,
  bar,
  open,
}) {
  const router = useRouter();
  const [expandedCategoryGroup, setExpandedCategoryGroup] = useState('Everyday');

  return (
    <>
      <View style={s.wrap}>
        {['Limits', 'Insights', 'Forecast'].map(p => chip(p, page === p, () => {
          if (page === p) return;
          router.dismissTo(p === 'Limits' ? '/budgets' : `/budgets/${p.toLowerCase()}`);
        }))}
        {chip('Categories', false, () => setCategoryManagerVisible(true))}
      </View>
      {page === 'Insights' &&
        (income + spent === 0 ? (
          <Text style={text}>Add some income and expenses this month to see your score.</Text>
        ) : (
          <>
            <View style={card}>
              {row('Financial score', `${score} / 100`)}
              {bar(score / 100, score < 50 ? red : green)}
            </View>
            <View style={card}>
              {row('This month', money(spent))}
              {row('Last month', money(lastSpent))}
              {row('Average per day', money(spent / today.getDate()))}
            </View>
            {tips.map(t => (
              <View key={t} style={card}>
                <Text style={text}>💡 {t}</Text>
              </View>
            ))}
            {(() => {
              const merchants = getMerchantSpending(data.items).slice(0, 5);
              const transport = getTransportAnalytics(data.items, today);
              const bnpl = getBnplSummary(data.bnplPlans);
              const subs = getSubscriptionProjections(data.subscriptions, data.preferences?.exchangeRates);
              return (
                <>
                  {merchants.length > 0 && (
                    <View style={card}>
                      <Text style={[text, { fontWeight: '700' }]}>Top Merchants</Text>
                      {merchants.map(m => row(m.name, money(m.total)))}
                    </View>
                  )}
                  {(transport.rideHailing > 0 || transport.fuel > 0 || transport.foodDelivery > 0) && (
                    <View style={card}>
                      <Text style={[text, { fontWeight: '700' }]}>Transport & Delivery</Text>
                      {transport.rideHailing > 0 && row('Ride-hailing', money(transport.rideHailing))}
                      {transport.uber > 0 && row('  Uber', money(transport.uber))}
                      {transport.pickme > 0 && row('  PickMe', money(transport.pickme))}
                      {transport.foodDelivery > 0 && row('Food delivery', money(transport.foodDelivery))}
                      {transport.fuel > 0 && row('Fuel', money(transport.fuel))}
                    </View>
                  )}
                  {subs.activeCount > 0 && (
                    <View style={card}>
                      <Text style={[text, { fontWeight: '700' }]}>Subscriptions</Text>
                      {row('Monthly projection', money(subs.monthly))}
                      {row('Annual projection', money(subs.annual))}
                      {subs.unpricedCount > 0 && row('Needs a currency rate', String(subs.unpricedCount), red)}
                    </View>
                  )}
                  {bnpl.outstanding > 0 && (
                    <View style={card}>
                      <Text style={[text, { fontWeight: '700' }]}>BNPL Obligations</Text>
                      {row('Total outstanding', money(bnpl.outstanding), red)}
                      {row('Due this month', money(bnpl.monthlyObligation))}
                    </View>
                  )}
                </>
              );
            })()}
          </>
        ))}
      {page === 'Forecast' && (
        <>
          <View style={card}>
            {row('Balance now', money(balance))}
            {[3, 6, 12].map(m => (
              <View key={m}>
                {row(`In ${m} months`, money(balance + net * m), balance + net * m < 0 ? red : green)}
              </View>
            ))}
            <Text style={text}>Estimate based on your monthly average. It gets better with more history.</Text>
          </View>
          <View style={card}>
            <Text style={text}>What if I…</Text>
            <TextInput
              style={[s.input, { backgroundColor: c.soft, color: c.text }]}
              value={cut}
              onChangeText={setCut}
              keyboardType="number-pad"
              placeholder="Spend less by (%)"
              placeholderTextColor={c.muted}
            />
            <TextInput
              style={[s.input, { backgroundColor: c.soft, color: c.text }]}
              value={extra}
              onChangeText={setExtra}
              keyboardType="number-pad"
              placeholder="Earn extra per month"
              placeholderTextColor={c.muted}
            />
            {row('Saved per month', money(whatIf), whatIf < 0 ? red : green)}
            {row('In 12 months', money(balance + whatIf * 12))}
            {data.goals.map(g => (
              <View key={g.id}>
                {row(
                  g.name,
                  g.saved >= g.target
                    ? 'Reached'
                    : whatIf > 0
                      ? `${Math.ceil((g.target - g.saved) / whatIf)} months`
                      : 'Not on track'
                )}
              </View>
            ))}
          </View>
        </>
      )}
      {page === 'Limits' && (
        <>
          {groupCategories(cats).map(group => (
            <View key={group.title} style={s.group}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ expanded: expandedCategoryGroup === group.title }}
                onPress={() => setExpandedCategoryGroup(current => current === group.title ? null : group.title)}
                style={[s.between, { paddingVertical: 4 }]}>
                <Text style={[text, { fontSize: 14, fontWeight: '700', opacity: 0.72 }]}>
                  {group.title}  ·  {group.categories.length}
                </Text>
                <Text style={[text, { fontSize: 18 }]}>{expandedCategoryGroup === group.title ? '−' : '+'}</Text>
              </Pressable>
              {expandedCategoryGroup === group.title && group.categories.map(([k, category]) => {
                const total = sum(expenses.filter(i => i.category === k));
                const limit = category.budget || data.limits?.[k] || 0;
                const color = category.color || '#94A3B8';
                return (
                  <Tap key={k} style={card} onPress={() => open('limit', k)}>
                    {row(`${icons[k]}  ${k}`, limit ? `${money(total)} / ${money(limit)}` : 'Set limit')}
                    {bar(limit ? total / limit : 0, limit && total > limit ? red : color)}
                  </Tap>
                );
              })}
            </View>
          ))}
          <View style={card}>
            <Text style={text}>50/30/20 plan</Text>
            {rule.map(([label, value, share]) => (
              <View key={label} style={s.group}>
                {row(label, `${money(value)} / ${money(income * share)}`)}
                {bar(income ? value / (income * share) : 0, blue)}
              </View>
            ))}
          </View>
        </>
      )}
    </>
  );
}
